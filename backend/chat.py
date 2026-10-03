"""Run one chat turn: call the agent, keep memory small, log the cost.

Shared by the CLI (main.py) and the web API (server.py), so both behave the same.
"""
import json
from datetime import datetime, timezone

from agents import Runner, SQLiteSession

MEMORY_DB = "data/memory.db"     # conversation memory (local SQLite, survives restarts)
AUDIT_PATH = "data/audit.jsonl"  # one line per turn: what was asked + token cost
MAX_HISTORY = 8                  # keep only the last N items so cost stays bounded
MAX_TURNS = 10                   # max model <-> tool round trips per user message


def open_session() -> SQLiteSession:
    return SQLiteSession("hub", MEMORY_DB)


async def run_turn(agent, session, text: str, hooks=None):
    """Send one user message through the agent and return the SDK result.

    If the run fails, roll the session back to how it was, so a half-finished
    tool call never poisons later turns. Then re-raise for the caller to show.
    """
    before = await session.get_items()
    try:
        result = await Runner.run(agent, text, session=session,
                                  hooks=hooks, max_turns=MAX_TURNS)
    except Exception:
        await _replace(session, before)
        raise
    _audit(text, result.context_wrapper.usage)
    await _trim(session)
    return result


async def _replace(session, items):
    await session.clear_session()
    await session.add_items(items)


async def _trim(session):
    """Keep only the last MAX_HISTORY items, starting on a user message.

    Starting on a user message means we never keep a tool call whose result was
    cut off — gpt-oss rejects history like that.
    """
    items = await session.get_items()
    if len(items) <= MAX_HISTORY:
        return
    keep = items[-MAX_HISTORY:]
    while keep and not (isinstance(keep[0], dict) and keep[0].get("role") == "user"):
        keep.pop(0)
    await _replace(session, keep)


async def record_decision(session, apr_id: str, action: str, approved: bool, outcome: str):
    """Tell the agent (via memory) and the audit log what the user decided.

    Without this the agent's history would still say "awaiting approval", so it
    couldn't know an email was actually sent or a request was declined.
    """
    verdict = "approved" if approved else "declined"
    note = f"[approval {apr_id}] The user {verdict} {action}. Outcome: {outcome}"
    await session.add_items([{"role": "user", "content": note}])
    _write({"approval": apr_id, "action": action, "approved": approved,
            "outcome": outcome})


def _audit(text: str, usage):
    _write({"input": text[:500],
            "tokens": {"in": usage.input_tokens, "out": usage.output_tokens,
                       "total": usage.total_tokens}})


def _write(record: dict):
    record = {"ts": datetime.now(timezone.utc).isoformat(), **record}
    with open(AUDIT_PATH, "a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")
