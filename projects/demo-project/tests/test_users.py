"""/users/me — authorize-first contract (see .claude/rules/api.md).

These two tests are the red-path target: demo/red-path.patch inverts the
`principal is None` check in src/api/users.py and both go red.
"""
from fastapi.testclient import TestClient

from src.auth import issue_token
from src.main import app

client = TestClient(app)


def test_me_with_valid_token() -> None:
    token = issue_token("alice")
    resp = client.get("/users/me", params={"token": token})
    assert resp.status_code == 200
    assert resp.json() == {"user": {"name": "Alice"}}


def test_me_rejects_garbage_token() -> None:
    resp = client.get("/users/me", params={"token": "tok_garbage"})
    assert resp.json() == {"error": "unauthorized"}
