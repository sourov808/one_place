# one_place

One AI control desk for your accounts. Talk to it in plain English; it reads
your Gmail, Calendar, and GitHub and drafts actions on your behalf — but it
**never writes without your approval**.

Reads run freely. Every write (send an email, create a calendar event) is
proposed first and only executes after you click **approve**.

---

## Why

Jumping between Gmail, Calendar, and GitHub all day is noise. one_place puts one
natural-language desk in front of all of them, with a human-in-the-loop gate so
the AI can never take an irreversible action on its own.

## How it works

```
        you (plain English)
              │
      ┌───────▼────────┐
      │   one agent    │   picks a tool in a single model call
      └───────┬────────┘
     ┌────────┼─────────┐
 ┌───▼──┐ ┌───▼────┐ ┌──▼────┐
 │ mail │ │calendar│ │github │   12 tools; GitHub is read-only
 └───┬──┘ └───┬────┘ └──┬────┘
     └────────┼─────────┘
       ┌──────▼──────┐
       │  approval   │   guarded writes → propose → you approve → execute
       └─────────────┘
```

- **One agent, all tools.** A single agent holds every tool, so each action
  costs one model call. An earlier version routed through per-service
  specialist agents, which doubled the calls for no gain at this size.
- **Two-step approval.** Reads happen during a request. Guarded actions are
  recorded, not run, then executed only on explicit approval.
- **Cost control.** Conversation memory is trimmed and token usage is bounded
  so a long chat stays cheap.

## Tech stack

**Backend** — Python 3.12 · FastAPI · [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) · Groq (`gpt-oss`) · Google API (Gmail + Calendar, OAuth) · SQLite (conversation memory)

**Frontend** — Next.js 16 · React 19 · Tailwind v4 · react-markdown · lucide-react · simple-icons

## Project layout

```
backend/
  server.py         FastAPI web API (POST /chat, POST /approve)
  main.py           CLI chat loop
  chat.py           run one turn: agent call, memory trim, rollback, audit log
  orchestrator.py   builds the single hub agent with every tool
  provider.py       Groq model factory (OpenAI-compatible client)
  approval.py       two-step guarded-action gate
  services/
    google/         Gmail tools + shared Google OAuth
    calendar/       Calendar tools
    github/         GitHub tools (read-only)
frontend/
  src/              Next.js control-desk UI
```

## Setup

### Backend

Requires Python 3.12+ and [uv](https://docs.astral.sh/uv/).

```bash
cd backend
cp .env.example .env      # then fill in your keys
uv sync
```

`.env` values:

```
GROQ_API_KEY=your-groq-key-here
GITHUB_TOKEN=your-github-pat-here
```

For Gmail + Calendar, drop your Google OAuth client at
`backend/services/google/credentials.json`. First run opens a browser to
authorize and writes `token.json` next to it. Both files are gitignored — never
commit them.

Run the web API:

```bash
uv run uvicorn server:app --reload
```

Or the CLI:

```bash
uv run python main.py
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

## API

| Method | Path       | Body               | Returns                               |
| ------ | ---------- | ------------------ | ------------------------------------- |
| POST   | `/chat`    | `{ text }`         | `{ answer, steps, tokens, pending? }` |
| POST   | `/approve` | `{ id, approved }` | `{ result }`                          |

Reads run during `/chat`. A guarded action comes back as `pending`; call
`/approve` to run or cancel it.

## Security

- Secrets (`.env`, `credentials.json`, `token.json`) are gitignored.
- The AI cannot execute a write action without explicit approval.
- Your approve/decline decision is written back into the agent's memory and
  the audit log (`data/audit.jsonl`).
- Google access uses the narrowest practical scopes (`gmail.readonly`,
  `gmail.send`, `calendar`); the GitHub token can be read-only.
