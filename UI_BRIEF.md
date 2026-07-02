# one_hub — UI Build Brief (for Gemini)

You are the design lead building the web interface for **one_hub**. Read this whole
brief before writing code. Follow the aesthetic direction *exactly* — it is a set of
deliberate choices, not suggestions. Do not fall back to generic defaults.

---

## 1. What this is

one_hub is a personal **control desk** for AI agents. The user connects services
(GitHub, Gmail, Google Calendar — more later). They type a request; an **orchestrator**
routes it to the right **specialist agent**; the specialist reads or acts on the service.
Anything outward or destructive (send email, book event) **pauses for the user's
approval** before it fires.

- **Audience:** one power user (the owner). Not a team, not enterprise. Personal, trusted, a little bit private.
- **The page's single job:** let the user dispatch a request, *watch the machinery work*, and *hold the approval lever*.
- **Mental model:** an observatory / mission desk — calm, warm, alive. The user is the operator, the agents are the crew.

Do **not** make this look like a SaaS analytics dashboard. No KPI card grids, no rainbow chart tiles.

---

## 2. Aesthetic direction — non-negotiable

### Palette — "Midnight Harbor"
A warm-dark room lit by brass and a cool signal light. Never pure black, never a stock blue.

| Token | Hex | Use |
|---|---|---|
| `--harbor` | `#10141F` | app background (deep indigo-navy, warm-leaning) |
| `--tide` | `#171C2B` | floating panel surfaces |
| `--tide-hi` | `#1F2637` | raised/hover surface |
| `--moonlight` | `#ECE7DC` | primary text (warm ivory, NOT #fff) |
| `--haze` | `#8A93A8` | secondary text, labels |
| `--brass` | `#C8873F` | primary accent — actions, active specialist, focus |
| `--aurora` | `#6FE3D2` | live/data signal — token counts, streaming, "working" |
| `--coral` | `#F2745E` | guarded/destructive, reject, alerts |

Rules: one accent leads at a time. **Brass** is the human/action color. **Aurora** is the
machine/live-data color. **Coral** appears *only* around guarded actions and errors. Backgrounds
carry a faint vertical gradient from `--harbor` to a hair darker at the base, plus one soft
off-screen aurora glow (very low opacity, blurred) that drifts slowly — the "room light."

### Typography
Do not use Inter/Roboto as the display face. Pair three roles:

- **Display — `Fraunces`** (variable, high optical size, soft-serif). Used with restraint for
  the desk name, section headers, big moments. Give it real weight and slightly tight tracking.
- **Body/UI — `Instrument Sans`** (humanist, warm). All prose, buttons, labels.
- **Data/Mono — `Geist Mono`** (or `JetBrains Mono`). Token counts, timestamps, the trace rail,
  anything numeric or machine-emitted. Mono is how the *machine* speaks; sans is how *people* speak.

Type scale is intentional, not a ramp of defaults. Headers can be large and confident; data is
small, tabular-nums, and quiet.

### Signature element — **The Trace Rail**
This is the one thing the interface is remembered by. A living vertical rail (right side on
desktop) that animates each step of a request *as it happens*:

```
orchestrator hears you
   └─ routes → GitHub specialist        [brass pulse]
        └─ tool: get_repo_tree           +412 tok   [aurora]
        └─ tool: read_file main.py       +980 tok
   └─ answer ready                        1.4k tok total
```

Each node lights up in sequence, mono cost accrues on the right edge, and the rail draws a
thin connecting line as it goes. When idle, the rail shows the last run, dimmed. This is the
"watch the machinery" promise made visible. Spend your craft here.

---

## 3. Layout

Desktop: a two-zone desk. Conversation on the left (the dialogue), the **instrument side** on
the right (floating specialist dock + trace rail + token meter). Everything on the right
*floats* over the background as glass panels — soft shadow, 1px inner light border, subtle
backdrop blur — never flush boxes.

```
┌──────────────────────────────────────────────────────────────┐
│  ✦ one_hub            [ services: GitHub ● Gmail ● Calendar ● ]│  ← top rail, glass, floats
├───────────────────────────────┬──────────────────────────────┤
│                               │   ┌── Specialist Dock ──┐     │
│   conversation thread         │   │ ◆ GitHub  (idle)     │←floating, drifts
│   ─ you                       │   │ ✉ Gmail   (active)   │ brass ring when active
│   ─ hub (streaming…)          │   │ ◷ Calendar(idle)     │     │
│                               │   └──────────────────────┘     │
│                               │                                │
│                               │   ┌── Trace Rail ──────┐       │
│                               │   │ • hears you        │       │
│   [ ask one_hub…        ↵ ]   │   │ └ routes → Gmail   │       │
│                               │   │   └ list_unread +…  │ mono  │
│                               │   └────────────────────┘       │
│                               │   ┌ token meter ────────┐      │
│                               │   │ this turn  1,412 ▓▓░ │aurora│
│                               │   │ session   18,904     │      │
│                               │   └──────────────────────┘      │
└───────────────────────────────┴──────────────────────────────┘
```

Mobile: single column. Conversation is primary; the trace rail collapses into an expandable
"show the work" strip under each hub answer; the specialist dock becomes a horizontal floating
chip row at the top; token meter tucks into the top rail.

---

## 4. Components (detail)

### Conversation thread
- User messages and hub replies. Hub replies stream in (typewriter-ish, but smooth — no jitter).
- A hub reply that used tools shows a small mono footer: `via Gmail · 1,412 tok · 2.3s`. Clicking
  it scrolls/expands the matching trace rail run.
- Markdown rendered (code blocks styled with the mono face on `--tide-hi`).
- Empty state is an invitation, not a logo: e.g. *"Your desk is quiet. Ask about a repo, your
  inbox, or what's on your week."* (sentence case, warm, specific — see voice.)

### Specialist Dock (floating)
- One card per connected service. Each gently drifts (a few px, slow, easing — ambient, not
  distracting; freeze on `prefers-reduced-motion`).
- States: **idle** (quiet, `--haze`), **active** (brass ring + soft glow while it's handling a
  turn), **needs-auth** (coral hairline + "connect" affordance).
- Card shows service name, an icon/glyph (not a generic logo dump — a considered mark), and a
  one-line status in mono: `last: read 3 unread`.

### Trace Rail — the signature (see §2)
- Streams step nodes live over WebSocket as the backend emits them.
- Node types: `routing`, `tool_call`, `tool_result`, `answer`. Each has a distinct quiet glyph.
- Token cost per tool node in `--aurora` mono, right-aligned; running total at the bottom.
- Idle: shows the previous run dimmed to ~40%.

### Token meter
- Two readouts, mono, tabular-nums: **this turn** (with a thin fill bar that fills as the turn
  runs) and **session total**. Aurora for the live number.
- A faint caption reminds the cost story without nagging: `free tier · resets daily`.

### Approval Deck (modal + trigger button) — REQUIRED, do this carefully
When the backend emits an `approval_request` (a guarded action like sending email or creating an
event), the flow is:

1. The relevant specialist card and the trace rail node turn **coral** and pulse once.
2. A modal — the **Approval Deck** — springs in (scale+fade, ~180ms, spring; fade only on
   reduced-motion). It is glass, centered, dims the desk behind it.
3. The modal shows a **preview of the exact action**, laid out like a real artifact, not a JSON
   dump. For an email: a mini letter (To / Subject / Body). For an event: a mini calendar card
   (title / when / where). Label it plainly: *"Gmail wants to send this."*
4. Two buttons, unambiguous:
   - **Send it** (primary, `--brass`) / for destructive ones the label matches the verb:
     *Send it*, *Book it*, *Delete it*.
   - **Not now** (secondary, quiet) — declines; nothing fires.
   - The primary button keeps the same verb the whole way: pressing *Send it* produces a toast
     *"Sent."* Never relabel mid-flow.
5. Keyboard: focus lands on **Not now** (safe default). Approve is *never* the default action and
   is not triggered by bare Enter — require an explicit click or a deliberate key. Esc = Not now.
6. On decision, the modal collapses, the trace rail node resolves to `approved`/`declined`, and
   the conversation gets a matching line.

The approval moment should feel weighty and clear — this is the human-in-the-loop. Don't make it
cute; make it legible and calm.

---

## 5. Motion
- **Page load:** desk assembles in a short stagger — background glow fades up, top rail settles,
  panels rise a few px into place. One orchestrated sequence, ~600ms total. Not a parade of effects.
- **Live work:** trace nodes reveal as emitted; active specialist card glows; token number counts up.
- **Hover:** floating panels lift slightly (shadow deepens, 1px border brightens).
- **Approval:** spring pop as specified.
- **Always:** honor `prefers-reduced-motion` — kill drift and springs, keep instant states.

## 6. Voice & copy (do NOT write robotic UI text)
- Conversational, plain verbs, sentence case. No "Submit", no "An error occurred", no exclamation
  marks except genuine good news.
- Name things by what the user controls: "Send it," not "Execute action." "Your inbox," not
  "Gmail resource."
- Errors give direction, in the interface's voice: *"Groq's free limit is used up for today —
  it resets overnight. Try again then, or switch models in settings."* — not *"Error 429."*
- Empty/idle states invite action (see thread empty state).
- The desk has a calm, competent personality — like a good chief of staff. Never chirpy, never
  corporate.

## 7. Data contract (so the UI wires to the Python backend)
The backend is a **local FastAPI server** (already built: `server.py`, run with
`uv run uvicorn server:app --reload`, default `http://127.0.0.1:8000`). Plain request/response,
no streaming. Two endpoints. Build the UI against this; a mocked demo mode should return the same
shapes.

**`POST /chat`** — send one user message.
```json
// request
{ "text": "send an email to sam about lunch" }

// response
{
  "answer": "I've drafted the email — approve to send.",
  "steps": [
    { "type": "routing", "to": "gmail_specialist" },
    { "type": "tool_call", "name": "list_unread" },
    { "type": "tool_result", "name": "list_unread" }
  ],
  "tokens": { "turn": 1412, "session": 18904 },
  "pending": {
    "id": "apr_1", "action": "SEND EMAIL", "verb": "Send it",
    "preview": { "to": "sam@x.com", "subject": "Lunch?", "body": "…" }
  }
}
```
- `pending` is **null** for safe turns (reads). When present, show the **Approval Deck** and block
  further chat until the user answers.
- Render `pending.preview` per action type: `SEND EMAIL` → mini letter (to/subject/body);
  `CREATE CALENDAR EVENT` → mini calendar card (title/start/end).
- `steps` renders the Trace Rail (after the turn — not live; that's fine locally).
- On failure the response is `{ "error": "human-readable, actionable message" }` — show it in the
  interface's voice, not as a raw error.

**`POST /approve`** — resolve a pending action.
```json
// request
{ "id": "apr_1", "approved": true }

// response
{ "result": "Email sent to sam@x.com." }
// or when declined:  { "result": "SEND EMAIL declined — nothing was done." }
// or if stale:       { "error": "That approval is unknown or already handled." }
```
Use `pending.verb` as the primary button label ("Send it" / "Book it"); on success show a toast
matching the verb ("Sent." / "Booked.").

## 8. Tech & quality floor
- **Stack:** React + Vite + TypeScript, Tailwind for tokens (map the palette to CSS vars), Framer
  Motion for the orchestrated/spring motion. Talk to the backend with `fetch` (two POST calls —
  see §7); no WebSocket. Keep it a clean SPA. Backend base URL configurable (default
  `http://127.0.0.1:8000`).
- Load the three fonts (Fraunces, Instrument Sans, Geist Mono) properly; set `font-variant-numeric:
  tabular-nums` on all data readouts.
- Responsive to mobile (§3). Visible keyboard focus rings (brass). Reduced-motion respected.
  Color contrast on `--moonlight`/`--harbor` must pass AA.
- Ship a mocked demo mode (fake event stream) so the whole thing — including a sample approval —
  can be seen without the backend.

---

**Build order:** tokens + fonts → floating layout shell → conversation thread → trace rail
(the signature — get it beautiful) → specialist dock → token meter → **approval deck** → motion
pass → mocked demo stream → responsive + a11y pass. Critique against this brief before finishing;
if any part looks like a default dashboard, redo that part and say what you changed.
