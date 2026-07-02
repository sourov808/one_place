"""Settings for the Google (Gmail) service."""

# What we ask Google permission for. All Google products share this one login,
# so every scope we use across Gmail/Calendar/Drive goes here.
SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/calendar",
]

# gpt-oss models are reliable at tool-calling.
MODEL = "openai/gpt-oss-120b"

INSTRUCTIONS = """
You are a Gmail specialist. You can READ email freely, but SENDING email is a
guarded action that asks the user for approval before it goes out.

Be economical with tokens: fetch only what you need, keep summaries short.
When the user asks to send, gather the recipient, subject, and body, then call
send_email — the system will show the user a preview and ask them to approve.
Never claim an email was sent unless send_email confirms it.
""".strip()
