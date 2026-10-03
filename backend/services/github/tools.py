"""The GitHub actions our AI can take. All READ-only.

Each @function_tool function is something the AI can choose to call.
The docstring under each one is what the AI reads to decide when to use it.
"""
import os
import json
import base64
from functools import cache

import httpx
from agents import function_tool

MAX_CHARS = 2500  # cap file reads so we don't waste tokens on huge files


def _strip_notebook(text: str) -> str:
    """Notebooks are huge JSON. Keep only cell source, drop outputs/images."""
    try:
        nb = json.loads(text)
    except json.JSONDecodeError:
        return text
    parts = []
    for cell in nb.get("cells", []):
        src = cell.get("source", [])
        if isinstance(src, list):
            src = "".join(src)
        kind = cell.get("cell_type", "code")
        parts.append(f"# --- {kind} cell ---\n{src}")
    return "\n\n".join(parts)


@cache
def _client() -> httpx.Client:
    """One shared connection to GitHub, built on first use.

    Built lazily (not at import) so GITHUB_TOKEN from .env is loaded by then.
    """
    return httpx.Client(
        base_url="https://api.github.com",
        headers={
            "Authorization": f"Bearer {os.environ.get('GITHUB_TOKEN')}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
        timeout=20.0,
    )


def _get(path: str, **params):
    """Make one GET request to GitHub and return the JSON. Raises on errors."""
    r = _client().get(path, params=params)
    r.raise_for_status()
    return r.json()


@function_tool
def list_repos(limit: int = 30) -> list[dict]:
    """List the user's GitHub repositories (most recently updated first)."""
    data = _get("/user/repos", per_page=100, sort="updated")
    repos = [{"full_name": d["full_name"], "private": d["private"],
              "description": d.get("description")} for d in data]
    return repos[:limit]


@function_tool
def repo_summary(full_name: str) -> dict:
    """Summarize a repo: language, description, default branch, README snippet."""
    d = _get(f"/repos/{full_name}")
    readme = ""
    try:
        rd = _get(f"/repos/{full_name}/readme")
        readme = base64.b64decode(rd["content"]).decode("utf-8", "replace")[:1000]
    except httpx.HTTPStatusError:
        pass
    return {"full_name": d["full_name"], "language": d.get("language"),
            "description": d.get("description"),
            "default_branch": d.get("default_branch"), "readme_snippet": readme}


@function_tool
def get_repo_tree(full_name: str) -> list[str]:
    """List every file path in a repo's default branch."""
    d = _get(f"/repos/{full_name}")
    branch = d.get("default_branch", "main")
    t = _get(f"/repos/{full_name}/git/trees/{branch}", recursive=1)
    paths = [e["path"] for e in t.get("tree", []) if e["type"] == "blob"]
    return paths[:100]  # cap so huge repos don't blow the token budget


@function_tool
def read_file(full_name: str, path: str,
              line_start: int = 0, line_end: int = 0) -> str:
    """Read a file's contents from a repo (long files are truncated).

    Optionally pass line_start and line_end (1-based) to read only a slice.
    Leave both at 0 to read from the top.
    """
    d = _get(f"/repos/{full_name}/contents/{path}")
    content = base64.b64decode(d["content"]).decode("utf-8", "replace")
    if path.endswith(".ipynb"):
        content = _strip_notebook(content)
    if line_start or line_end:
        lines = content.splitlines()
        content = "\n".join(lines[max(line_start - 1, 0):line_end or None])
    if len(content) > MAX_CHARS:
        content = content[:MAX_CHARS] + "\n...[truncated — ask for specific lines]"
    return content


@function_tool
def list_issues(full_name: str) -> list[dict]:
    """List a repo's open issues."""
    data = _get(f"/repos/{full_name}/issues", state="open", per_page=30)
    return [{"number": d["number"], "title": d["title"]}
            for d in data if "pull_request" not in d]


@function_tool
def list_prs(full_name: str) -> list[dict]:
    """List a repo's open pull requests."""
    data = _get(f"/repos/{full_name}/pulls", state="open", per_page=30)
    return [{"number": d["number"], "title": d["title"]} for d in data]


@function_tool
def search_code(full_name: str, query: str) -> list[dict]:
    """Search for code inside a repo."""
    data = _get("/search/code", q=f"{query} repo:{full_name}")
    return [{"path": i["path"]} for i in data.get("items", [])[:20]]


# All the tools, gathered for the agent to use.
ALL_TOOLS = [list_repos, repo_summary, get_repo_tree, read_file,
             list_issues, list_prs, search_code]
