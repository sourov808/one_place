"""one_hub — chat with an AI that can look at your services.

Run it with:  uv run python main.py
"""
import asyncio
from datetime import datetime, timezone

from dotenv import load_dotenv
from agents import Runner, set_tracing_disabled

from audit import log_turn

set_tracing_disabled(True)  # we don't upload traces to OpenAI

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
    print(f"one_hub — talking to: {ACTIVE}. Type your question, or Ctrl-C to quit.")

    while True:
        try:
            user = input("\nyou> ").strip()
        except (EOFError, KeyboardInterrupt):
            print("\nbye")
            return
        if not user:
            continue

        result = await Runner.run(agent, user)

        # Log the turn (with token cost if the SDK gives it to us).
        ts = datetime.now(timezone.utc).isoformat()
        usage = getattr(result, "usage", None)
        tokens = None
        if usage is not None:
            tokens = {"in": getattr(usage, "input_tokens", None),
                      "out": getattr(usage, "output_tokens", None)}
        log_turn(user, ts, tokens)

        print(f"\nhub> {result.final_output}")


if __name__ == "__main__":
    asyncio.run(main())
