"""Builds the Google Calendar specialist agent."""
from agents import Agent
from provider import build_model
from services.calendar import config
from services.calendar.tools import ALL_TOOLS


def build_agent() -> Agent:
    return Agent(
        name="Calendar specialist",
        instructions=config.INSTRUCTIONS,
        model=build_model(config.MODEL),
        tools=ALL_TOOLS,
    )
