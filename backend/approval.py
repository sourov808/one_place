"""Human-in-the-loop gate for guarded (outward/destructive) actions.

Two modes:
- "cli"  : ask in the terminal, run the action immediately if approved.
- "web"  : DON'T run it. Record the proposed action and return a marker; the
           web server runs it later when the user clicks approve (see resolve()).

Guarded tools call request_approval(action, preview, execute). `execute` is a
zero-arg function that actually performs the action and returns a result string.
"""
import itertools

_MODE = "cli"
_pending = {}                 # id -> {action, preview, verb, execute}
_ids = itertools.count(1)


def set_mode(mode: str) -> None:
    global _MODE
    _MODE = mode


# ---- CLI prompt -----------------------------------------------------------
def _prompt(action: str, preview: dict) -> bool:
    print(f"\n⏸  APPROVAL NEEDED — {action}")
    for k, v in preview.items():
        s = str(v)
        print(f"    {k}: {s[:300] + '…' if len(s) > 300 else s}")
    return input("    approve? [y/N] ").strip().lower() in ("y", "yes", "approve")


# ---- the entry point guarded tools use ------------------------------------
def request_approval(action: str, preview: dict, execute, verb: str = "Approve") -> str:
    if _MODE == "cli":
        if _prompt(action, preview):
            return execute()
        return f"Rejected by user — {action} was not performed."
    # web mode: defer. Record it; the server resolves it on /approve.
    apr_id = f"apr_{next(_ids)}"
    _pending[apr_id] = {"action": action, "preview": preview, "verb": verb,
                        "execute": execute}
    return (f"PREPARED and awaiting the user's approval (id={apr_id}). "
            f"Do not claim it was done — tell the user to approve it.")


# ---- server-side helpers (web mode) ---------------------------------------
def pending_ids() -> set:
    return set(_pending.keys())


def public_view(apr_id: str) -> dict | None:
    """The safe-to-send description of a pending approval (no execute fn)."""
    p = _pending.get(apr_id)
    if not p:
        return None
    return {"id": apr_id, "action": p["action"],
            "preview": p["preview"], "verb": p["verb"]}


def resolve(apr_id: str, approved: bool) -> dict:
    p = _pending.pop(apr_id, None)
    if not p:
        return {"error": "That approval is unknown or already handled."}
    if not approved:
        return {"result": f"{p['action']} declined — nothing was done."}
    try:
        return {"result": p["execute"]()}
    except Exception as e:
        return {"error": f"{p['action']} failed: {e}"}
