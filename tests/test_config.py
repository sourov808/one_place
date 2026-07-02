import textwrap
import pytest
from core.config import load_config, ConfigError


def _write(tmp_path, toml):
    p = tmp_path / "config.toml"
    p.write_text(textwrap.dedent(toml))
    return str(p)


def test_role_resolves_provider_and_env_key(tmp_path, monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "sk-test")
    path = _write(tmp_path, """
        active_service = "github"
        enabled_services = ["github"]
        [providers.groq]
        base_url = "https://api.groq.com/openai/v1"
        api_key_env = "GROQ_API_KEY"
        [roles.router]
        provider = "groq"
        model = "llama-3.1-8b-instant"
        [services.github]
        token_env = "GITHUB_TOKEN"
    """)
    cfg = load_config(path)
    r = cfg.role("router")
    assert r.model == "llama-3.1-8b-instant"
    assert r.base_url == "https://api.groq.com/openai/v1"
    assert r.api_key == "sk-test"


def test_missing_env_key_raises(tmp_path, monkeypatch):
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    path = _write(tmp_path, """
        active_service = "github"
        enabled_services = ["github"]
        [providers.groq]
        base_url = "https://api.groq.com/openai/v1"
        api_key_env = "GROQ_API_KEY"
        [roles.router]
        provider = "groq"
        model = "x"
        [services.github]
        token_env = "GITHUB_TOKEN"
    """)
    cfg = load_config(path)
    with pytest.raises(ConfigError):
        cfg.role("router")
