# one_hub — kickoff prompt

Copy the block below and paste it to Claude once you've opened this `one_hub` folder in your editor.

---

I'm building **one_hub**: a single AI-driven control hub that connects many of my services and automates work across them.

**Vision**
- Connect services: Google (Calendar, Gmail, Drive), X (Twitter), LinkedIn, GitHub, Notion — extensible to more later.
- User picks which services to enable/authorize.
- AI agents do full lifecycle work per service: **check / read, create, post, update, delete, research, and trace/log activity**.
- Multi-agent: an orchestrator routes to per-service specialist agents.
- **Human-in-the-loop**: any destructive or outward action (post, delete, send, book) needs my approval before it fires.
- **Realtime**: reads live state at request time; can also run on a schedule.
- Stack: Python + OpenAI Agents SDK (I have an API key). Prefer `uv` for deps.

**What I want from you now**
1. Don't write code yet. Brainstorm the design with me first (one question at a time).
2. Flag scope — this is big; help me decompose into phases/sub-projects and pick what to build first.
3. Propose 2-3 architecture approaches with tradeoffs + your recommendation.
4. Cover: how services register/auth, the tool/permission model, human-in-loop approval flow, activity tracing/audit log, config for "user selects service", and how agents are structured.
5. Then write a design spec, let me review, then a build plan.

Start by asking me your first clarifying question.
