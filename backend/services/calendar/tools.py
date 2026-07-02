"""Google Calendar actions. Reading is safe; creating an event is guarded."""
from datetime import datetime, timezone

from agents import function_tool

from approval import request_approval
from services.google.auth import get_service

# Calendar client, built lazily on first use (reuses the shared Google login).
_svc = None


def _client():
    global _svc
    if _svc is None:
        _svc = get_service("calendar", "v3")
    return _svc


@function_tool
def list_events(limit: int = 10) -> list[dict]:
    """List upcoming events from the primary calendar (soonest first)."""
    now = datetime.now(timezone.utc).isoformat()
    res = _client().events().list(
        calendarId="primary", maxResults=limit,
        singleEvents=True, orderBy="startTime",
        timeMin=now,  # only upcoming events
    ).execute()
    out = []
    for e in res.get("items", []):
        start = e.get("start", {})
        out.append({"id": e["id"], "summary": e.get("summary", "(no title)"),
                    "start": start.get("dateTime", start.get("date", ""))})
    return out


@function_tool
def create_event(summary: str, start: str, end: str) -> str:
    """Create a calendar event. GUARDED: asks the user to approve first.

    start and end are ISO 8601 datetimes, e.g. "2026-07-05T15:00:00+06:00".
    """
    def _do():
        body = {"summary": summary,
                "start": {"dateTime": start}, "end": {"dateTime": end}}
        ev = _client().events().insert(calendarId="primary", body=body).execute()
        return f"Event created: {ev.get('htmlLink', 'ok')}"

    return request_approval("CREATE CALENDAR EVENT",
                            {"title": summary, "start": start, "end": end},
                            _do, verb="Book it")


ALL_TOOLS = [list_events, create_event]
