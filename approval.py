"""Human-in-the-loop gate. Guarded (outward/destructive) actions call confirm()
before doing anything real, so you approve them first.
"""


def confirm(action: str, details: dict) -> bool:
    """Show a preview and ask the user to approve. Returns True if approved."""
    print(f"\n⏸  APPROVAL NEEDED — {action}")
    for k, v in details.items():
        preview = str(v)
        if len(preview) > 300:
            preview = preview[:300] + "…"
        print(f"    {k}: {preview}")
    answer = input("    approve? [y/N] ").strip().lower()
    return answer in ("y", "yes", "approve")
