"""Gmail actions. Reading is safe; sending is guarded (asks for approval)."""
import base64
from email.message import EmailMessage

from agents import function_tool

from approval import request_approval
from services.google.auth import get_gmail

# Gmail client, built lazily on first use (that's when the sign-in happens).
_svc = None


def _client():
    global _svc
    if _svc is None:
        _svc = get_gmail()
    return _svc


@function_tool
def list_unread(limit: int = 10) -> list[dict]:
    """List recent unread emails (sender, subject, snippet)."""
    res = _client().users().messages().list(
        userId="me", q="is:unread", maxResults=limit).execute()
    out = []
    for m in res.get("messages", []):
        msg = _client().users().messages().get(
            userId="me", id=m["id"], format="metadata",
            metadataHeaders=["From", "Subject"]).execute()
        headers = {h["name"]: h["value"] for h in msg["payload"]["headers"]}
        out.append({"id": m["id"], "from": headers.get("From", ""),
                    "subject": headers.get("Subject", ""),
                    "snippet": msg.get("snippet", "")[:200]})
    return out


@function_tool
def read_email(message_id: str) -> str:
    """Read the full plain-text body of one email by its id."""
    msg = _client().users().messages().get(
        userId="me", id=message_id, format="full").execute()
    payload = msg["payload"]
    parts = payload.get("parts", [payload])
    for p in parts:
        if p.get("mimeType") == "text/plain":
            data = p["body"].get("data", "")
            return base64.urlsafe_b64decode(data).decode("utf-8", "replace")[:3000]
    return msg.get("snippet", "")


@function_tool
def send_email(to: str, subject: str, body: str) -> str:
    """Send an email. GUARDED: asks the user to approve before sending."""
    def _do():
        msg = EmailMessage()
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(body)
        raw = base64.urlsafe_b64encode(msg.as_bytes()).decode()
        _client().users().messages().send(userId="me", body={"raw": raw}).execute()
        return f"Email sent to {to}."

    return request_approval("SEND EMAIL",
                            {"to": to, "subject": subject, "body": body},
                            _do, verb="Send it")


ALL_TOOLS = [list_unread, read_email, send_email]
