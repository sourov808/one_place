# one_hub — Design Spec

**Date:** 2026-07-02
**Status:** Approved for planning

## 1. Vision

Single-user AI control hub. One chat interface drives AI agents that work across many
services (Google, X, LinkedIn, GitHub, Notion, extensible). An orchestrator agent routes
requests to per-service specialist agents that perform the service's lifecycle work
(read, create, post, update, delete, research) with a full activity trace. Any outward or
destructive action requires the user's approval before it fires.

Stack: Python + OpenAI Agents SDK, `uv` for dependencies.

## 2. Scope

This is a large system. It is decomposed into a skeleton plus per-service slices. Each
service is built and shipped independently, reusing the same core.

### v1 (this spec's build target)
- Chat-first interface (REPL). Scheduling is out of scope for v1.
- Exactly ONE active service at a time. No cross-service coordination.
- First service: **GitHub, read-only** — the agent explains repositories only.
- Core safety machinery (approval gate + audit log) built even though GitHub v1 uses no
  guarded actions, so it is ready for later services.

### Explicitly deferred (not v1)
- Writes/guarded actions on GitHub.
- Additional services (Gmail second, then Notion / X / LinkedIn).
- Scheduling / autonomous runs.
- Approval editing, batch approval, persisted approval queue.
- Multi-user, remote backend, MCP servers.

## 3. Architecture

Monolith with plugin seams. A single Python process runs the orchestrator, which hands off
to at most one specialist agent (the active service). Services are plugins implementing a
common `Service` interface, so adding a service is a drop-in — the core does not change.

Rejected alternatives:
- Pure monolith (no seams): cheap now but every new service edits the core.
- Separate API/worker or MCP backend: prod-shaped but premature for a single-user learner.

### Agent topology
- **Orchestrator** (cheap model): holds the conversation, classifies intent, hands off to
  the active service's specialist. Does no service work itself.
- **Specialist** (stronger model): built from the active service's tools and instructions.
  Executes the actual work via tools. One active service ⇒ at most one handoff, no fan-out.

### Directory layout
```
one_hub/
  main.py                # chat REPL loop (entry point)
  config.toml            # provider + per-role models + enabled/active service
  .env                   # secrets (gitignored): GROQ_API_KEY, GITHUB_TOKEN
  core/
    orchestrator.py      # router agent: classify intent, pick active service, hand off
    approval.py          # guarded-action gate: preview -> approve/reject (in-session)
    audit.py             # append-only JSONL + SQLite index
    models.py            # provider config -> Agents SDK model per role
    registry.py          # discovers + loads Service plugins
  services/
    base.py              # Service interface (the plugin contract)
    github/
      service.py         # implements Service: metadata, auth, tools, classify
      client.py          # thin GitHub API wrapper (paginated, token-capped)
      tools.py           # @function_tool definitions (read-only for v1)
  data/
    audit.jsonl
    onehub.db            # audit index; later: approvals, token accounting
```

## 4. Core contracts

### `Service` interface (`services/base.py`)
```python
class Service(Protocol):
    name: str                          # "github"
    display_name: str                  # "GitHub"

    def auth(self) -> AuthResult              # load + validate credentials
    def tools(self) -> list[Tool]             # Agents SDK @function_tool list
    def classify(self, tool_name: str) -> Risk  # SAFE | GUARDED
    def specialist_instructions(self) -> str  # system prompt for the specialist
```
- `registry.py` scans `services/`, loads each `Service`. Config names which are enabled and
  which one is active. The orchestrator builds the specialist from the active service's
  `tools()` and `specialist_instructions()`.
- Risk classification lives with the service because only the service knows which tool
  writes. `classify()` is what the approval gate reads to decide pause-or-go.

### Risk levels
- **SAFE** — reads. Run immediately.
- **GUARDED** — writes / outward / destructive actions. Pause for approval.

## 5. GitHub service (v1, read-only)

All tools are SAFE. No guarded tools registered.

- `list_repos()` — the user's repositories
- `get_repo_tree(repo)` — file/folder structure
- `read_file(repo, path)` — file contents, token-capped
- `list_issues(repo)` — read only
- `list_prs(repo)` — read only
- `search_code(repo, query)`
- `repo_summary(repo)` — languages, README, structure overview

Auth: personal access token from `GITHUB_TOKEN` env var. Client wraps the GitHub REST API,
paginates, and caps response size before returning to the agent.

Specialist answers questions like: "explain this repo", "what's the file structure",
"what does x.py do", "summarize the open issues".

## 6. Approval flow (built in core, unused by GitHub v1)

Every tool call runs through a wrapper:
1. Specialist calls a tool, e.g. `create_issue(repo, title, body)`.
2. Wrapper calls `service.classify(tool_name)`.
3. If `GUARDED`: raise an approval request carrying the exact payload instead of executing.
4. Chat loop catches it and prints a preview (service, action, arguments), then asks
   `approve / reject`.
5. `approve` -> wrapper executes the real call. `reject` -> returns "rejected by user" to the
   agent so it can adapt.
6. If `SAFE`: execute immediately, no prompt.

v1 is in-session only — no persisted queue; a restart clears any pending approval.

## 7. Audit log

Every action, SAFE or GUARDED, is logged append-only to `data/audit.jsonl`:
```jsonl
{"ts":"2026-07-02T10:00:00Z","service":"github","tool":"read_file","risk":"SAFE",
 "args":{"repo":"x/y","path":"main.py"},"decision":"auto","result":"ok",
 "tokens":{"in":800,"out":120}}
```
JSONL is the full human-readable trace. SQLite (`onehub.db`) indexes it for later queries
("what happened today"). Token counts are logged per action to support the cost goal.

## 8. Cost strategy

- **Model tiering**: cheap model for the orchestrator/router, stronger model only for the
  specialist. Configured per role.
- Cap tool-output tokens: truncate/paginate GitHub responses before feeding them back.
- Do not resend full history — summarize old turns.
- Cache system prompts. One active service ⇒ no fan-out.
- Log token counts per action for visibility.

## 9. Configuration

`config.toml` controls services and models; secrets live in `.env` (gitignored) and config
only names the env var.
```toml
active_service = "github"
enabled_services = ["github"]

[providers.groq]
base_url = "https://api.groq.com/openai/v1"
api_key_env = "GROQ_API_KEY"

[roles.router]
provider = "groq"
model = "llama-3.1-8b-instant"

[roles.specialist]
provider = "groq"
model = "llama-3.3-70b-versatile"

[services.github]
token_env = "GITHUB_TOKEN"
```

Model provider is a config knob. Default is Groq (OpenAI-compatible, free tier) for dev.
Swapping to OpenAI or another paid provider is a config edit — no code change. Groq models
must support function/tool calling (Agents SDK requires it).

## 10. Run

```bash
uv init && uv add openai-agents httpx python-dotenv tomli
# put GROQ_API_KEY and GITHUB_TOKEN in .env
uv run python main.py
```

Chat loop: load config -> load `.env` -> registry loads active service -> build orchestrator
and specialist -> loop { read input -> Runner.run(orchestrator, input) -> print reply }.
Approval prompts (Section 6) interrupt inline.

## 11. Success criteria (v1)

- `uv run python main.py` starts a chat.
- Asking "list my repos" returns the user's real GitHub repos.
- Asking "explain the structure of <repo>" returns an accurate file tree + summary.
- Asking "what does <file> do" reads the real file and explains it.
- Every tool call appears in `data/audit.jsonl` with token counts.
- Router uses the cheap model, specialist uses the stronger model (verifiable in logs).
- Provider can be swapped via config with no code change.

## 12. Build order (per-teaching, one piece at a time)

1. Project scaffold: `uv` init, deps, `.env`, `config.toml` loader.
2. `models.py`: provider config -> Agents SDK model per role. Verify a bare model call.
3. `services/base.py`: the `Service` interface + Risk enum.
4. GitHub `client.py`: token auth + one read call (`list_repos`).
5. GitHub `tools.py` + `service.py`: wrap client calls as SAFE tools.
6. `registry.py`: load the active service.
7. `orchestrator.py`: orchestrator + specialist, handoff.
8. `audit.py`: log every tool call.
9. `approval.py`: gate (built, exercised later).
10. `main.py`: wire the chat loop.
