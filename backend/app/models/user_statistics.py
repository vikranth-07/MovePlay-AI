"""UserStatistics SQLAlchemy ORM model — aggregated per-user gameplay & fitness totals."""

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class UserStatistics(Base):
    __tablename__ = "user_statistics"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        index=True,
        nullable=False,
    )
    total_games_played: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    highest_score: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_duration_seconds: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_jumps: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_squats: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_move_left: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    total_move_right: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    accuracy_sum: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    accuracy_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    average_accuracy: Mapped[float | None] = mapped_column(Float, nullable=True)

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user = relationship("User", back_populates="statistics")
