"""Authentication Pydantic schemas."""

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.user import UserProfileResponse


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=32, pattern=r"^[a-zA-Z0-9_-]+$")
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    display_name: str | None = Field(default=None, min_length=1, max_length=60)
    bio: str = Field(default="", max_length=280)
    fitness_goal: str = Field(default="", max_length=160)


class LoginRequest(BaseModel):
    identifier: str = Field(..., min_length=3, max_length=255, description="Username or email")
    password: str = Field(..., min_length=1, max_length=128)


class TokenResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    access_token: str
    token_type: str = "bearer"
    expires_at: str
    user: UserProfileResponse


class LogoutResponse(BaseModel):
    message: str
