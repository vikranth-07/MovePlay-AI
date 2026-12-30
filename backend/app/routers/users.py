"""User profile and user-specific statistics routes."""

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models.game_score import GameScore
from app.models.user import User
from app.models.user_statistics import UserStatistics
from app.schemas.user import UserProfileResponse, UserStatsResponse, UserUpdateRequest

router = APIRouter(prefix="/api/v1/users", tags=["Users"])

GAME_IDS = ("finger-pop", "finger-slice", "finger-maze", "gesture-memory")


@router.get("/me", response_model=UserProfileResponse)
def get_my_profile(current_user: User = Depends(get_current_user)) -> UserProfileResponse:
    return UserProfileResponse.model_validate(current_user)


@router.put("/me", response_model=UserProfileResponse)
def update_my_profile(
    payload: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserProfileResponse:
    if payload.display_name is not None:
        current_user.display_name = payload.display_name.strip()
    if payload.bio is not None:
        current_user.bio = payload.bio.strip()
    if payload.fitness_goal is not None:
        current_user.fitness_goal = payload.fitness_goal.strip()

    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserProfileResponse.model_validate(current_user)


@router.get("/me/stats", response_model=UserStatsResponse)
def get_my_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserStatsResponse:
    stats = (
        db.query(UserStatistics)
        .filter(UserStatistics.user_id == current_user.id)
        .first()
    )
    if stats is None:
        stats = UserStatistics(user_id=current_user.id)
        db.add(stats)
        db.commit()
        db.refresh(stats)

    best_rows = (
        db.query(GameScore.game_id, func.max(GameScore.score))
        .filter(GameScore.user_id == current_user.id)
        .group_by(GameScore.game_id)
        .all()
    )
    best_by_game = {gid: 0 for gid in GAME_IDS}
    for gid, max_score in best_rows:
        best_by_game[gid] = int(max_score or 0)

    return UserStatsResponse(
        user_id=current_user.id,
        total_games_played=stats.total_games_played,
        total_score=stats.total_score,
        highest_score=stats.highest_score,
        total_duration_seconds=stats.total_duration_seconds,
        total_jumps=stats.total_jumps,
        total_squats=stats.total_squats,
        total_move_left=stats.total_move_left,
        total_move_right=stats.total_move_right,
        average_accuracy=stats.average_accuracy,
        best_score_by_game=best_by_game,
        updated_at=stats.updated_at,
    )
