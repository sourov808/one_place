"""one_hub — chat with an AI that can look at your services.

Run it with:  uv run python main.py
"""
import asyncio
from datetime import datetime, timezone

from dotenv import load_dotenv
from agents import Runner, SQLiteSession, set_tracing_disabled

from audit import log_turn

set_tracing_disabled(True)  # we don't upload traces to OpenAI

# Where the conversation is remembered (a local file, free, survives restarts).
MEMORY_DB = "data/memory.db"

# Keep only the most recent N messages so cost stays bounded as you chat.
MAX_HISTORY = 8


def _is_user(item) -> bool:
    return isinstance(item, dict) and item.get("role") == "user"


async def trim_history(session):
    """Keep only recent messages to control cost.

    Trims to the last MAX_HISTORY items, then drops leading items until the
    window starts on a user message — so we never keep an orphaned tool call
    without its result (which breaks the gpt-oss/harmony encoder).
    """
    items = await session.get_items()
    if len(items) <= MAX_HISTORY:
        return
    keep = items[-MAX_HISTORY:]
    while keep and not _is_user(keep[0]):
        keep.pop(0)
    await session.clear_session()
    await session.add_items(keep)

# Which service is active. Change this one line to switch services later.
ACTIVE = "github"


def build_active_agent():
    if ACTIVE == "github":
        from services.github.agent import build_agent
        return build_agent()
    raise ValueError(f"Unknown service: {ACTIVE}")


async def main():
    load_dotenv()                 # read secrets from .env
    agent = build_active_agent()  # build the specialist
    session = SQLiteSession(ACTIVE, MEMORY_DB)  # remembers this conversation
    print(f"one_hub — talking to: {ACTIVE}. Type your question, or Ctrl-C to quit.")

    while True:
        try:
            user = input("\nyou> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nbye")
            return
        if not user:
            continue
        if user == "/reset":
            await session.clear_session()
            print("memory cleared.")
            continue

        before = await session.get_items()  # snapshot to roll back on failure
        try:
            result = await Runner.run(agent, user, session=session, max_turns=6)
        except Exception as e:
            # Roll back any partial messages this failed turn saved, so broken
            # tool-call state never poisons future turns. Then keep chatting.
            await session.clear_session()
            await session.add_items(before)
            print(f"\n[!] Something went wrong on that turn: {e}")
            continue

        # Log the turn with token cost. Usage lives on context_wrapper.
        ts = datetime.now(timezone.utc).isoformat()
        usage = result.context_wrapper.usage
        tokens = {"in": usage.input_tokens, "out": usage.output_tokens,
                  "total": usage.total_tokens}
        log_turn(user, ts, tokens)
        await trim_history(session)  # keep cost bounded

        print(f"\nhub> {result.final_output}")


if __name__ == "__main__":
    asyncio.run(main())
