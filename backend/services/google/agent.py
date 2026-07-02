"""Builds the Gmail specialist agent."""
from agents import Agent
from provider import build_model
from services.google import config
from services.google.tools import ALL_TOOLS


def build_agent() -> Agent:
    return Agent(
        name="Gmail specialist",
        instructions=config.INSTRUCTIONS,
        model=build_model(config.MODEL),
        tools=ALL_TOOLS,
    )
