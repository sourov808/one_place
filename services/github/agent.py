"""Builds the GitHub specialist agent from its model, instructions, and tools."""
from agents import Agent
from provider import build_model
from services.github import config
from services.github.tools import ALL_TOOLS


def build_agent() -> Agent:
    return Agent(
        name="GitHub specialist",
        instructions=config.INSTRUCTIONS,
        model=build_model(config.MODEL),
        tools=ALL_TOOLS,
    )
