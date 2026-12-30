"""Leaderboard API router with overall and game-mode filtered rankings."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.game_score import GameScore
from app.models.user import User
from app.models.user_statistics import UserStatistics
from app.schemas.game import GameIdLiteral, LeaderboardEntryResponse

router = APIRouter(prefix="/api/v1/leaderboard", tags=["Leaderboard"])


@router.get("", response_model=list[LeaderboardEntryResponse])
def get_leaderboard(
    game_id: GameIdLiteral | None = Query(
        default=None,
        description="Optional filter by game mode (motion-runner, squat-challenge, target-catcher, balance-challenge)",
    ),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> list[LeaderboardEntryResponse]:
    if game_id is None:
        rows = (
            db.query(User, UserStatistics)
            .join(UserStatistics, UserStatistics.user_id == User.id)
            .filter(User.is_active.is_(True))
            .order_by(desc(UserStatistics.total_score), desc(UserStatistics.highest_score))
            .limit(limit)
            .all()
        )
        return [
            LeaderboardEntryResponse(
                rank=idx,
                username=user.username,
                display_name=user.display_name,
                total_score=int(stats.total_score),
                best_score=int(stats.highest_score),
                games_played=int(stats.total_games_played),
                game_id=None,
            )
            for idx, (user, stats) in enumerate(rows, start=1)
        ]

    # Per-game mode ranking using indexed GameScore rows
    sub_total = func.sum(GameScore.score).label("total_score")
    sub_best = func.max(GameScore.score).label("best_score")
    sub_count = func.count(GameScore.id).label("games_played")

    rows = (
        db.query(User.username, User.display_name, sub_total, sub_best, sub_count)
        .join(GameScore, GameScore.user_id == User.id)
        .filter(User.is_active.is_(True), GameScore.game_id == game_id)
        .group_by(User.id, User.username, User.display_name)
        .order_by(desc(sub_best), desc(sub_total))
        .limit(limit)
        .all()
    )

    return [
        LeaderboardEntryResponse(
            rank=idx,
            username=username,
            display_name=display_name,
            total_score=int(total_score or 0),
            best_score=int(best_score or 0),
            games_played=int(games_played or 0),
            game_id=game_id,
        )
        for idx, (username, display_name, total_score, best_score, games_played) in enumerate(
            rows, start=1
        )
    ]
