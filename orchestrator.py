"""The manager. Reads your message and hands off to the right specialist.

With more than one service, a router avoids you having to pick manually.
"""
from agents import Agent
from provider import build_model
from services.github.agent import build_agent as build_github
from services.google.agent import build_agent as build_gmail

# Router does simple routing, so a smaller/cheaper model is fine.
ROUTER_MODEL = "openai/gpt-oss-20b"


def build_orchestrator() -> Agent:
    github = build_github()
    github.handoff_description = "GitHub: repositories, code, file structure, issues, pull requests."

    gmail = build_gmail()
    gmail.handoff_description = "Gmail: reading the inbox and sending email."

    return Agent(
        name="orchestrator",
        instructions=(
            "You route the user's request to the right specialist by handing off. "
            "GitHub/code/repo questions go to the GitHub specialist. Email/inbox/send "
            "questions go to the Gmail specialist. Do not answer yourself — hand off. "
            "If it's unclear which, ask one short clarifying question."
        ),
        model=build_model(ROUTER_MODEL),
        handoffs=[github, gmail],
    )
