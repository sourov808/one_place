"""Where our AI models come from. Right now: Groq (free, fast).

To switch to OpenAI or another provider later, change only this file.
"""
import os
from openai import AsyncOpenAI
from agents import OpenAIChatCompletionsModel

# Groq speaks the same "language" as OpenAI, so we use the OpenAI client
# but point it at Groq's address.
BASE_URL = "https://api.groq.com/openai/v1"
API_KEY_ENV = "GROQ_API_KEY"


def build_model(name: str):
    """Turn a model name into a ready-to-use model object."""
    api_key = os.environ.get(API_KEY_ENV)
    if not api_key:
        raise RuntimeError(f"Missing {API_KEY_ENV} in your .env file")
    client = AsyncOpenAI(base_url=BASE_URL, api_key=api_key)
    return OpenAIChatCompletionsModel(model=name, openai_client=client)
