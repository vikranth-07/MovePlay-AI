"""User profile and aggregated statistics Pydantic schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class UserProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: str
    display_name: str
    bio: str
    fitness_goal: str
    is_active: bool
    created_at: datetime


class UserUpdateRequest(BaseModel):
    display_name: str | None = Field(default=None, min_length=1, max_length=60)
    bio: str | None = Field(default=None, max_length=280)
    fitness_goal: str | None = Field(default=None, max_length=160)


class UserStatsResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    total_games_played: int
    total_score: int
    highest_score: int
    total_duration_seconds: int
    total_jumps: int
    total_squats: int
    total_move_left: int
    total_move_right: int
    average_accuracy: float | None
    best_score_by_game: dict[str, int]
    updated_at: datetime
