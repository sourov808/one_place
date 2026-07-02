"""Writes a diary line for every chat turn to data/audit.jsonl."""
import json

AUDIT_PATH = "data/audit.jsonl"


def log_turn(user_input: str, ts: str, tokens=None):
    """Append one line: what the user asked, when, and token cost."""
    record = {"ts": ts, "input": user_input[:500], "tokens": tokens}
    with open(AUDIT_PATH, "a", encoding="utf-8") as f:
        f.write(json.dumps(record) + "\n")
