"""Authentication routes: register, login, logout, current user."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.deps import get_current_user, get_token_payload
from app.models.revoked_token import RevokedToken
from app.models.user import User
from app.models.user_statistics import UserStatistics
from app.schemas.auth import LoginRequest, LogoutResponse, RegisterRequest, TokenResponse
from app.schemas.user import UserProfileResponse

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    normalized_username = payload.username.strip().lower()
    normalized_email = str(payload.email).strip().lower()

    existing = (
        db.query(User)
        .filter(or_(User.username == normalized_username, User.email == normalized_email))
        .first()
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with that username or email already exists.",
        )

    user = User(
        username=normalized_username,
        email=normalized_email,
        display_name=(payload.display_name or payload.username).strip(),
        bio=payload.bio.strip(),
        fitness_goal=payload.fitness_goal.strip(),
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.flush()

    # Create initial zeroed statistics row for the new user
    stats = UserStatistics(user_id=user.id)
    db.add(stats)
    db.commit()
    db.refresh(user)

    token, _jti, expires_at = create_access_token(user.id)
    return TokenResponse(
        access_token=token,
        expires_at=expires_at.isoformat(),
        user=UserProfileResponse.model_validate(user),
    )


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    ident = payload.identifier.strip().lower()
    user = (
        db.query(User)
        .filter(or_(User.username == ident, User.email == ident))
        .first()
    )

    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username/email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account is inactive.",
        )

    token, _jti, expires_at = create_access_token(user.id)
    return TokenResponse(
        access_token=token,
        expires_at=expires_at.isoformat(),
        user=UserProfileResponse.model_validate(user),
    )


@router.post("/logout", response_model=LogoutResponse)
def logout(
    token_info: tuple[str, dict] = Depends(get_token_payload),
    db: Session = Depends(get_db),
) -> LogoutResponse:
    _, payload = token_info
    jti = str(payload["jti"])
    exp_ts = int(payload["exp"])
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)

    already = db.query(RevokedToken).filter(RevokedToken.jti == jti).first()
    if already is None:
        db.add(RevokedToken(jti=jti, expires_at=expires_at))
        db.commit()

    return LogoutResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserProfileResponse)
def read_me(current_user: User = Depends(get_current_user)) -> UserProfileResponse:
    return UserProfileResponse.model_validate(current_user)
