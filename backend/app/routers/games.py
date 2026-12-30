"""Game session and score routes (protected — gameplay telemetry only, no video)."""

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models.game_score import GameScore
from app.models.game_session import GameSession
from app.models.user import User
from app.models.user_statistics import UserStatistics
from app.schemas.game import GameIdLiteral, GameSessionCreate, GameSessionResponse

router = APIRouter(prefix="/api/v1/games", tags=["Games"])


@router.post("/sessions", response_model=GameSessionResponse, status_code=status.HTTP_201_CREATED)
def record_game_session(
    payload: GameSessionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> GameSessionResponse:
    session = GameSession(
        user_id=current_user.id,
        game_id=payload.game_id,
        game_title=payload.game_title.strip(),
        difficulty=payload.difficulty,
        score=payload.score,
        duration_seconds=payload.duration_seconds,
        jumps=payload.jumps,
        squats=payload.squats,
        move_left=payload.move_left,
        move_right=payload.move_right,
        movement_accuracy=payload.movement_accuracy,
        orbs_collected=payload.orbs_collected,
        obstacles_cleared=payload.obstacles_cleared,
        reps_completed=payload.reps_completed,
        stability_percent=payload.stability_percent,
    )
    db.add(session)
    db.flush()

    score_row = GameScore(
        user_id=current_user.id,
        session_id=session.id,
        game_id=session.game_id,
        difficulty=session.difficulty,
        score=session.score,
        achieved_at=session.played_at,
    )
    db.add(score_row)

    stats = (
        db.query(UserStatistics)
        .filter(UserStatistics.user_id == current_user.id)
        .first()
    )
    if stats is None:
        stats = UserStatistics(user_id=current_user.id)
        db.add(stats)

    stats.total_games_played += 1
    stats.total_score += session.score
    stats.highest_score = max(stats.highest_score, session.score)
    stats.total_duration_seconds += session.duration_seconds
    stats.total_jumps += session.jumps
    stats.total_squats += session.squats
    stats.total_move_left += session.move_left
    stats.total_move_right += session.move_right

    if session.movement_accuracy is not None:
        stats.accuracy_sum += float(session.movement_accuracy)
        stats.accuracy_count += 1
        stats.average_accuracy = round(stats.accuracy_sum / stats.accuracy_count, 2)

    db.commit()
    db.refresh(session)
    return GameSessionResponse.model_validate(session)


@router.get("/sessions", response_model=list[GameSessionResponse])
def list_my_sessions(
    game_id: GameIdLiteral | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[GameSessionResponse]:
    query = db.query(GameSession).filter(GameSession.user_id == current_user.id)
    if game_id is not None:
        query = query.filter(GameSession.game_id == game_id)
    rows = query.order_by(GameSession.played_at.desc()).limit(limit).all()
    return [GameSessionResponse.model_validate(r) for r in rows]


@router.get("/scores/best", response_model=dict[str, int])
def get_my_best_scores(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, int]:
    defaults = {
        "finger-pop": 0,
        "finger-slice": 0,
        "finger-maze": 0,
        "gesture-memory": 0,
    }
    rows = (
        db.query(GameScore.game_id, func.max(GameScore.score))
        .filter(GameScore.user_id == current_user.id)
        .group_by(GameScore.game_id)
        .all()
    )
    for gid, best in rows:
        defaults[gid] = int(best or 0)
    return defaults
