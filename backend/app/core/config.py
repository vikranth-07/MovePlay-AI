"""Environment-driven application configuration for MovePlay AI backend."""

import os
import secrets
import warnings
from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _default_dev_secret() -> str:
    # Ephemeral secret for local dev/testing when SECRET_KEY is unset.
    # Production deployments MUST explicitly supply SECRET_KEY in the environment.
    env = os.getenv("ENVIRONMENT", "development").lower()
    if env == "production":
        raise RuntimeError("SECRET_KEY environment variable is required in production.")
    warnings.warn(
        "SECRET_KEY is not set; using an ephemeral random key for this process.",
        stacklevel=2,
    )
    return secrets.token_urlsafe(48)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "MovePlay AI API"
    app_version: str = "0.6.0"
    environment: str = "development"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/moveplay_ai"
    secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    @field_validator("secret_key", mode="after")
    @classmethod
    def ensure_secret_key(cls, value: str) -> str:
        if value and value.strip():
            return value.strip()
        return _default_dev_secret()

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
