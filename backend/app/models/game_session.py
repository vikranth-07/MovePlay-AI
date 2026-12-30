"""GameSession SQLAlchemy ORM model — stores gameplay telemetry only (no video)."""

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class GameSession(Base):
    __tablename__ = "game_sessions"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    game_id: Mapped[str] = mapped_column(String(40), index=True, nullable=False)
    game_title: Mapped[str] = mapped_column(String(80), nullable=False)
    difficulty: Mapped[str] = mapped_column(String(16), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    # Real movement counts (no webcam video stored)
    jumps: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    squats: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    move_left: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    move_right: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    movement_accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)

    orbs_collected: Mapped[int | None] = mapped_column(Integer, nullable=True)
    obstacles_cleared: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reps_completed: Mapped[int | None] = mapped_column(Integer, nullable=True)
    stability_percent: Mapped[int | None] = mapped_column(Integer, nullable=True)

    played_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        index=True,
        nullable=False,
    )

    user = relationship("User", back_populates="sessions")
    game_score = relationship("GameScore", back_populates="session", uselist=False, cascade="all, delete-orphan")
