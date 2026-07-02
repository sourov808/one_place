"""Local web API for one_hub. Run:  uv run uvicorn server:app --reload

Request/response, two-step approval:
  POST /chat    {text}            -> {answer, steps, tokens, pending?}
  POST /approve {id, approved}    -> {result}

Reads are done during /chat. Guarded actions (send email, create event) are
NOT run during /chat — they're recorded and run on /approve (see approval.py).
"""
import asyncio

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from agents import Runner, RunHooks, SQLiteSession, set_tracing_disabled

import approval
from orchestrator import build_orchestrator
from main import trim_history  # reuse the cost-control trim

load_dotenv()
set_tracing_disabled(True)
approval.set_mode("web")       # defer guarded actions to /approve

app = FastAPI(title="one_hub")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

_agent = build_orchestrator()
_session = SQLiteSession("hub", "data/memory.db")
_lock = asyncio.Lock()         # one turn at a time (agent + session aren't concurrent-safe)
_session_tokens = 0


class StepCollector(RunHooks):
    """Records each tool the orchestrator calls, so the UI can show the trace."""
    def __init__(self):
        self.steps = []

    async def on_tool_start(self, context, agent, tool, *a, **k):
        if tool.name.endswith("_specialist"):
            self.steps.append({"type": "routing", "to": tool.name})
        else:
            self.steps.append({"type": "tool_call", "name": tool.name})

    async def on_tool_end(self, context, agent, tool, result=None, *a, **k):
        self.steps.append({"type": "tool_result", "name": tool.name})


class ChatIn(BaseModel):
    text: str


class ApproveIn(BaseModel):
    id: str
    approved: bool


@app.post("/chat")
async def chat(body: ChatIn):
    global _session_tokens
    async with _lock:
        before_ids = approval.pending_ids()
        hooks = StepCollector()
        try:
            result = await Runner.run(_agent, body.text, session=_session,
                                      hooks=hooks, max_turns=10)
        except Exception as e:
            return {"error": f"That didn't go through: {e}"}

        usage = result.context_wrapper.usage
        _session_tokens += usage.total_tokens
        await trim_history(_session)

        # Did a guarded action get proposed this turn?
        new_ids = approval.pending_ids() - before_ids
        pending = approval.public_view(next(iter(new_ids))) if new_ids else None

        return {
            "answer": result.final_output,
            "steps": hooks.steps,
            "tokens": {"turn": usage.total_tokens, "session": _session_tokens},
            "pending": pending,
        }


@app.post("/approve")
async def approve(body: ApproveIn):
    return approval.resolve(body.id, body.approved)


@app.post("/reset")
async def reset():
    global _session_tokens
    async with _lock:
        await _session.clear_session()
        _session_tokens = 0
    return {"ok": True}


@app.get("/health")
async def health():
    return {"ok": True}
