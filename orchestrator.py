"""The manager. Reads your message and calls the right specialist.

Note: we use specialists as TOOLS (agent.as_tool) rather than SDK "handoffs".
Handoff tools have no parameters, and Groq rejects zero-parameter tool schemas.
Specialist-as-tool takes an input string, so its schema is valid on Groq.
"""
from agents import Agent
from provider import build_model
from services.github.agent import build_agent as build_github
from services.google.agent import build_agent as build_gmail
from services.calendar.agent import build_agent as build_calendar

# Router does simple routing, so a smaller/cheaper model is fine.
ROUTER_MODEL = "openai/gpt-oss-20b"


def build_orchestrator() -> Agent:
    github_tool = build_github().as_tool(
        tool_name="github_specialist",
        tool_description="Handle GitHub requests: repos, code, file structure, issues, PRs.",
    )
    gmail_tool = build_gmail().as_tool(
        tool_name="gmail_specialist",
        tool_description="Handle Gmail requests: read the inbox and send email.",
    )
    calendar_tool = build_calendar().as_tool(
        tool_name="calendar_specialist",
        tool_description="Handle Google Calendar requests: list upcoming events and create events.",
    )

    return Agent(
        name="orchestrator",
        instructions=(
            "You route the user's request to the right specialist tool and then "
            "relay the specialist's answer back to the user, unchanged. "
            "GitHub/code/repo questions -> github_specialist. "
            "Email/inbox/send questions -> gmail_specialist. "
            "Calendar/schedule/event questions -> calendar_specialist. "
            "Do not try to answer service questions yourself."
        ),
        model=build_model(ROUTER_MODEL),
        tools=[github_tool, gmail_tool, calendar_tool],
    )
