import base64
import httpx

API = "https://api.github.com"


class GitHubClient:
    def __init__(self, token: str, max_chars: int = 8000):
        self.max_chars = max_chars
        self._c = httpx.Client(
            base_url=API,
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
            },
            timeout=20.0,
        )

    def _get(self, path: str, **params):
        r = self._c.get(path, params=params)
        r.raise_for_status()
        return r.json()

    def list_repos(self) -> list[dict]:
        data = self._get("/user/repos", per_page=100, sort="updated")
        return [
            {"full_name": d["full_name"], "private": d["private"],
             "description": d.get("description")}
            for d in data
        ]

    def repo_summary(self, full_name: str) -> dict:
        d = self._get(f"/repos/{full_name}")
        readme = ""
        try:
            rd = self._get(f"/repos/{full_name}/readme")
            readme = base64.b64decode(rd["content"]).decode("utf-8", "replace")[:1000]
        except httpx.HTTPStatusError:
            pass
        return {"full_name": d["full_name"], "language": d.get("language"),
                "description": d.get("description"),
                "default_branch": d.get("default_branch"),
                "readme_snippet": readme}

    def get_tree(self, full_name: str) -> list[str]:
        d = self._get(f"/repos/{full_name}")
        branch = d.get("default_branch", "main")
        t = self._get(f"/repos/{full_name}/git/trees/{branch}", recursive=1)
        return [e["path"] for e in t.get("tree", []) if e["type"] == "blob"]

    def read_file(self, full_name: str, path: str) -> str:
        d = self._get(f"/repos/{full_name}/contents/{path}")
        content = base64.b64decode(d["content"]).decode("utf-8", "replace")
        return content[: self.max_chars]

    def list_issues(self, full_name: str) -> list[dict]:
        data = self._get(f"/repos/{full_name}/issues", state="open", per_page=30)
        return [{"number": d["number"], "title": d["title"]}
                for d in data if "pull_request" not in d]

    def list_prs(self, full_name: str) -> list[dict]:
        data = self._get(f"/repos/{full_name}/pulls", state="open", per_page=30)
        return [{"number": d["number"], "title": d["title"]} for d in data]

    def search_code(self, full_name: str, query: str) -> list[dict]:
        data = self._get("/search/code", q=f"{query} repo:{full_name}")
        return [{"path": i["path"]} for i in data.get("items", [])[:20]]
