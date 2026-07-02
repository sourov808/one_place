from services.base import Risk


def test_risk_has_safe_and_guarded():
    assert Risk.SAFE.name == "SAFE"
    assert Risk.GUARDED.name == "GUARDED"
