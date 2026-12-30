"""Game session, score, and leaderboard Pydantic schemas."""

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

GameIdLiteral = Literal[
    "finger-pop",
    "finger-slice",
    "finger-maze",
    "gesture-memory",
]

DifficultyLiteral = Literal["easy", "medium", "hard"]


class GameSessionCreate(BaseModel):
    """Stores gameplay metrics only — explicitly forbids video/frame payloads."""

    model_config = ConfigDict(extra="forbid")

    game_id: GameIdLiteral
    game_title: str = Field(..., min_length=1, max_length=80)
    difficulty: DifficultyLiteral
    score: int = Field(..., ge=0, le=10_000_000)
    duration_seconds: int = Field(..., ge=1, le=86_400)
    jumps: int = Field(default=0, ge=0, le=100_000)
    squats: int = Field(default=0, ge=0, le=100_000)
    move_left: int = Field(default=0, ge=0, le=100_000)
    move_right: int = Field(default=0, ge=0, le=100_000)
    movement_accuracy: float | None = Field(default=None, ge=0, le=100)
    orbs_collected: int | None = Field(default=None, ge=0, le=100_000)
    obstacles_cleared: int | None = Field(default=None, ge=0, le=100_000)
    reps_completed: int | None = Field(default=None, ge=0, le=100_000)
    stability_percent: int | None = Field(default=None, ge=0, le=100)


class GameSessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    game_id: str
    game_title: str
    difficulty: str
    score: int
    duration_seconds: int
    jumps: int
    squats: int
    move_left: int
    move_right: int
    movement_accuracy: float | None
    orbs_collected: int | None
    obstacles_cleared: int | None
    reps_completed: int | None
    stability_percent: int | None
    played_at: datetime


class LeaderboardEntryResponse(BaseModel):
    rank: int
    username: str
    display_name: str
    total_score: int
    best_score: int
    games_played: int
    game_id: str | None = None
