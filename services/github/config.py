"""Settings for the GitHub service. Everything you'd tweak lives here."""

# Which env var (in .env) holds your GitHub token.
TOKEN_ENV = "GITHUB_TOKEN"

# Which AI model this specialist uses. gpt-oss models are reliable at tool-calling.
MODEL = "openai/gpt-oss-20b"

# The specialist's job description. The AI reads this to know how to behave.
INSTRUCTIONS = """
You are a GitHub specialist. You can only READ — never claim to change anything.

Use your tools to look at repositories, file structures, files, issues, and pull
requests, then explain what you find clearly and concisely.

Tips: use get_repo_tree to see a repo's layout before reading files. Read only the
files you actually need. Repo names look like "owner/repo".
""".strip()
