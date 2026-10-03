"""Local web API for one_place. Run:  uv run uvicorn server:app --reload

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
from agents import RunHooks, set_tracing_disabled

import approval
from chat import open_session, record_decision, run_turn
from orchestrator import build_orchestrator

load_dotenv()
set_tracing_disabled(True)
approval.set_mode("web")       # defer guarded actions to /approve

app = FastAPI(title="one_place")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"],
)

_agent = build_orchestrator()
_session = open_session()
_lock = asyncio.Lock()         # one turn at a time (agent + session aren't concurrent-safe)
_session_tokens = 0


class StepCollector(RunHooks):
    """Records each tool the agent calls, so the UI can show the trace."""
    def __init__(self):
        self.steps = []

    async def on_tool_start(self, context, agent, tool, *a, **k):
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
            result = await run_turn(_agent, _session, body.text, hooks=hooks)
        except Exception as e:
            return {"error": f"That didn't go through: {e}"}

        turn_tokens = result.context_wrapper.usage.total_tokens
        _session_tokens += turn_tokens

        # Did a guarded action get proposed this turn?
        new_ids = approval.pending_ids() - before_ids
        pending = approval.public_view(next(iter(new_ids))) if new_ids else None

        return {
            "answer": result.final_output,
            "steps": hooks.steps,
            "tokens": {"turn": turn_tokens, "session": _session_tokens},
            "pending": pending,
        }


@app.post("/approve")
async def approve(body: ApproveIn):
    async with _lock:
        view = approval.public_view(body.id)   # grab the action name before it's popped
        outcome = approval.resolve(body.id, body.approved)
        if view:  # feed the decision back into the agent's memory + audit log
            text = outcome.get("result") or outcome.get("error")
            await record_decision(_session, body.id, view["action"], body.approved, text)
        return outcome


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
