# one_hub

One AI control desk for your accounts. Talk to it in plain English; it reads
your Gmail, Calendar, and GitHub and drafts actions on your behalf — but it
**never writes without your approval**.

Reads run freely. Every write (send an email, create a calendar event) is
proposed first and only executes after you click **approve**.

---

## Why

Jumping between Gmail, Calendar, and GitHub all day is noise. one_hub puts one
natural-language desk in front of all of them, with a human-in-the-loop gate so
the AI can never take an irreversible action on its own.

## How it works

```
        you (plain English)
              │
        ┌─────▼─────┐
        │ orchestrator │   reads intent, routes to a specialist
        └─────┬─────┘
     ┌────────┼────────┐
 ┌───▼──┐ ┌───▼───┐ ┌──▼────┐
 │ mail │ │calendar│ │github │   each owns only its own tools + scopes
 └───┬──┘ └───┬───┘ └──┬────┘
     └────────┼────────┘
        ┌─────▼─────┐
        │  approval  │   guarded writes → propose → you approve → execute
        └───────────┘
```

- **Orchestrator + specialists.** One router reads intent and hands off to a
  dedicated agent per service. Each agent holds only its own tools and
  permissions — no single object holding every key.
- **Two-step approval.** Reads happen during a request. Guarded actions are
  recorded, not run, then executed only on explicit approval.
- **Cost control.** Conversation memory is trimmed and token usage is bounded
  so a long chat stays cheap.

## Tech stack

**Backend** — Python 3.12 · FastAPI · [OpenAI Agents SDK](https://github.com/openai/openai-agents-python) · Groq (`gpt-oss`) · Google API (Gmail + Calendar, OAuth) · SQLite (conversation memory)

**Frontend** — Next.js 16 · React 19 · Tailwind v4 · Framer Motion · lucide-react

## Project layout

```
backend/
  server.py         FastAPI web API (POST /chat, POST /approve)
  main.py           CLI chat loop
  orchestrator.py   builds the router + specialist agents
  provider.py       Groq model factory (OpenAI-compatible client)
  approval.py       two-step guarded-action gate
  audit.py          per-turn logging
  services/
    google/         Gmail agent, tools, OAuth
    calendar/       Calendar agent + tools
    github/         GitHub agent + tools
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

| Method | Path       | Body                       | Returns                          |
|--------|------------|----------------------------|----------------------------------|
| POST   | `/chat`    | `{ text }`                 | `{ answer, steps, tokens, pending? }` |
| POST   | `/approve` | `{ id, approved }`         | `{ result }`                     |

Reads run during `/chat`. A guarded action comes back as `pending`; call
`/approve` to run or cancel it.

## Security

- Secrets (`.env`, `credentials.json`, `token.json`) are gitignored.
- The AI cannot execute a write action without explicit approval.
- Each specialist agent is scoped to only its own service.

## Roadmap

- More services (Slack, Notion, Linear)
- Per-action policies (auto-approve low-risk, always-ask high-risk)
- Audit view in the UI

---

Built in public. Feedback welcome.
