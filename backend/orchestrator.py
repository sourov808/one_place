"""The hub agent. One agent, all tools, single hop.

Why flat (no specialist-as-tool routing): a single agent that owns every leaf
tool needs only ONE model hop per turn. The old design chained two hops
(orchestrator picks a specialist tool, then the specialist model picks a leaf
tool), which cost extra tokens for no benefit on Groq. Flat is cheaper and
simpler. gpt-oss-20b handles all the tools at once reliably.
"""
from agents import Agent
from provider import build_model

from services.github.tools import ALL_TOOLS as GITHUB_TOOLS
from services.google.tools import ALL_TOOLS as GMAIL_TOOLS
from services.calendar.tools import ALL_TOOLS as CALENDAR_TOOLS

# gpt-oss-20b is reliable at tool-calling on Groq and cheap — good default for
# keeping cost low.
HUB_MODEL = "openai/gpt-oss-20b"

INSTRUCTIONS = """
You are one_place, an assistant with tools for GitHub, Gmail, and Google Calendar.
Pick the right tool for the user's request and call it. Be economical with
tokens: fetch only what you need, keep answers short. GitHub is READ only.
Sending email and creating calendar events are guarded — gather the details,
call the tool, and the system asks the user to approve. Never claim an email was
sent or an event created unless the tool confirms it.
""".strip()


def build_orchestrator() -> Agent:
    return Agent(
        name="one_place",
        instructions=INSTRUCTIONS,
        model=build_model(HUB_MODEL),
        tools=[*GITHUB_TOOLS, *GMAIL_TOOLS, *CALENDAR_TOOLS],
    )
