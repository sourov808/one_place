"""one_place — chat with an AI that can look at your services, in the terminal.

Run it with:  uv run python main.py
"""
import asyncio

from dotenv import load_dotenv
from agents import set_tracing_disabled

from chat import open_session, run_turn
from orchestrator import build_orchestrator

set_tracing_disabled(True)  # we don't upload traces to OpenAI


async def main():
    load_dotenv()                    # read secrets from .env
    agent = build_orchestrator()
    session = open_session()
    print("one_place — ask about GitHub, Gmail or Calendar. Ctrl-C to quit, /reset to clear memory.")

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

        try:
            result = await run_turn(agent, session, user)
        except Exception as e:
            print(f"\n[!] Something went wrong on that turn: {e}")
            continue
        print(f"\nhub> {result.final_output}")


if __name__ == "__main__":
    asyncio.run(main())
