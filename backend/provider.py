"""Where our AI models come from.

We use Groq cloud. Groq speaks the same "language" as OpenAI, so we use the
OpenAI client and just point it at Groq's address. Set GROQ_API_KEY in your
.env file.
"""
import os
from openai import AsyncOpenAI
from agents import OpenAIChatCompletionsModel

GROQ_BASE_URL = "https://api.groq.com/openai/v1"


def build_model(name: str):
    """Turn a model name into a ready-to-use model object."""
    api_key = os.environ.get("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("Missing GROQ_API_KEY in your .env file")

    client = AsyncOpenAI(base_url=GROQ_BASE_URL, api_key=api_key)
    return OpenAIChatCompletionsModel(model=name, openai_client=client)
