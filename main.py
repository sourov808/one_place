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

        try:
            result = await Runner.run(agent, user, session=session)
        except Exception as e:
            # One bad turn shouldn't kill the chat. Report and keep going.
            print(f"\n[!] Something went wrong on that turn: {e}")
            continue

        # Log the turn with token cost. Usage lives on context_wrapper.
        ts = datetime.now(timezone.utc).isoformat()
        usage = result.context_wrapper.usage
        tokens = {"in": usage.input_tokens, "out": usage.output_tokens,
                  "total": usage.total_tokens}
        log_turn(user, ts, tokens)

        print(f"\nhub> {result.final_output}")


if __name__ == "__main__":
    asyncio.run(main())
