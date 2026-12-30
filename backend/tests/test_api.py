"""Comprehensive API & authentication test suite for MovePlay AI backend (hand-gesture games)."""

import os
import sys
import tempfile
from pathlib import Path

_backend_root = Path(__file__).resolve().parents[1]
if str(_backend_root) not in sys.path:
    sys.path.insert(0, str(_backend_root))

_tmp_dir = tempfile.TemporaryDirectory()
_test_db_path = Path(_tmp_dir.name) / "test_moveplay.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path.as_posix()}"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-do-not-use-in-prod"
os.environ["ENVIRONMENT"] = "testing"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(scope="session", autouse=True)
def dispose_test_engine():
    yield
    engine.dispose()
    _tmp_dir.cleanup()


@pytest.fixture(autouse=True)
def reset_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def register_user(client: TestClient, username: str, email: str, password: str = "StrongPass123!"):
    return client.post(
        "/api/v1/auth/register",
        json={
            "username": username,
            "email": email,
            "password": password,
            "display_name": username.capitalize(),
            "fitness_goal": "Precision finger control",
        },
    )


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_check(client: TestClient):
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_register_login_me_and_logout_revocation(client: TestClient):
    reg = register_user(client, "alex", "alex@example.com")
    assert reg.status_code == 201
    data = reg.json()
    assert data["token_type"] == "bearer"
    assert "hashed_password" not in data["user"]
    token = data["access_token"]

    assert register_user(client, "alex", "alex2@example.com").status_code == 409
    assert client.post("/api/v1/auth/login", json={"identifier": "alex@example.com", "password": "wrong"}).status_code == 401

    ok = client.post("/api/v1/auth/login", json={"identifier": "alex@example.com", "password": "StrongPass123!"})
    assert ok.status_code == 200
    login_token = ok.json()["access_token"]

    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers=auth_header(login_token)).status_code == 200

    assert client.post("/api/v1/auth/logout", headers=auth_header(login_token)).status_code == 200
    assert client.get("/api/v1/auth/me", headers=auth_header(login_token)).status_code == 401
    assert client.get("/api/v1/auth/me", headers=auth_header(token)).status_code == 200


def test_game_session_validation_stats_and_video_rejection(client: TestClient):
    token = register_user(client, "player", "player@example.com").json()["access_token"]

    bad_video = client.post(
        "/api/v1/games/sessions",
        headers=auth_header(token),
        json={
            "game_id": "finger-pop",
            "game_title": "Finger Pop Challenge",
            "difficulty": "medium",
            "score": 100,
            "duration_seconds": 30,
            "video_blob": "not-allowed",
        },
    )
    assert bad_video.status_code == 422

    # Obsolete full-body game ID rejected
    old_game = client.post(
        "/api/v1/games/sessions",
        headers=auth_header(token),
        json={
            "game_id": "motion-runner",
            "game_title": "Old Game",
            "difficulty": "medium",
            "score": 100,
            "duration_seconds": 30,
        },
    )
    assert old_game.status_code == 422

    s1 = client.post(
        "/api/v1/games/sessions",
        headers=auth_header(token),
        json={
            "game_id": "finger-pop",
            "game_title": "Finger Pop Challenge",
            "difficulty": "medium",
            "score": 650,
            "duration_seconds": 60,
            "jumps": 24,
            "squats": 0,
            "movement_accuracy": 92.0,
        },
    )
    assert s1.status_code == 201

    s2 = client.post(
        "/api/v1/games/sessions",
        headers=auth_header(token),
        json={
            "game_id": "finger-slice",
            "game_title": "Finger Slice",
            "difficulty": "hard",
            "score": 450,
            "duration_seconds": 60,
            "jumps": 0,
            "squats": 18,
            "movement_accuracy": 88.0,
        },
    )
    assert s2.status_code == 201

    stats = client.get("/api/v1/users/me/stats", headers=auth_header(token)).json()
    assert stats["total_games_played"] == 2
    assert stats["total_score"] == 1100
    assert stats["average_accuracy"] == 90.0
    assert stats["best_score_by_game"]["finger-pop"] == 650
    assert stats["best_score_by_game"]["finger-slice"] == 450
    assert stats["best_score_by_game"]["finger-maze"] == 0
    assert stats["best_score_by_game"]["gesture-memory"] == 0


def test_leaderboard_overall_and_filtered_by_game(client: TestClient):
    t_maya = register_user(client, "maya", "maya@example.com").json()["access_token"]
    t_sam = register_user(client, "sam", "sam@example.com").json()["access_token"]

    client.post(
        "/api/v1/games/sessions",
        headers=auth_header(t_maya),
        json={
            "game_id": "finger-pop",
            "game_title": "Finger Pop Challenge",
            "difficulty": "medium",
            "score": 900,
            "duration_seconds": 60,
        },
    )
    client.post(
        "/api/v1/games/sessions",
        headers=auth_header(t_sam),
        json={
            "game_id": "gesture-memory",
            "game_title": "Gesture Memory Match",
            "difficulty": "hard",
            "score": 780,
            "duration_seconds": 75,
        },
    )

    overall = client.get("/api/v1/leaderboard").json()
    assert [row["username"] for row in overall] == ["maya", "sam"]

    mem_board = client.get("/api/v1/leaderboard?game_id=gesture-memory").json()
    assert len(mem_board) == 1
    assert mem_board[0]["username"] == "sam"
    assert mem_board[0]["best_score"] == 780
