"""Token issue/validate round-trip.

Deliberately NOT tested: what an *expired* token does. That behavior is the
planted "before" state that `/demo-refactor` changes (None → raise TokenExpired),
and pinning it here would turn a Session-1 demo into a red build.
"""
from src.auth import issue_token, validateToken


def test_valid_token_resolves_subject() -> None:
    token = issue_token("alice")
    principal = validateToken(token)
    assert principal is not None
    assert principal.subject == "alice"


def test_unknown_token_is_rejected() -> None:
    assert validateToken("tok_never_issued") is None
