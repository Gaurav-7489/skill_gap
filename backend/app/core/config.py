from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[3]
DEV_SECRET = "local-dev-only-change-this-skillbridge-key"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=(ROOT / ".env", ".env"), extra="ignore")
    app_env: Literal["development", "test", "production"] = "development"
    database_url: str = "postgresql+psycopg://skillbridge:skillbridge@localhost:5432/skillbridge"
    jwt_secret: str = Field(DEV_SECRET, min_length=32)
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    cookie_secure: bool = False
    cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    access_minutes: int = Field(15, ge=1, le=60)
    refresh_days: int = Field(14, ge=1, le=90)
    upload_max_bytes: int = Field(5 * 1024 * 1024, ge=1024, le=10 * 1024 * 1024)
    semantic_model_path: str = ""
    match_weights: str = "50,25,15,10"
    seed_demo_accounts: bool = False
    bootstrap_admin_email: str = ""
    bootstrap_admin_password: str = ""

    @model_validator(mode="after")
    def validate_deployment(self):
        if self.cookie_samesite == "none" and not self.cookie_secure:
            raise ValueError("SameSite=None requires secure cookies")
        if self.app_env == "production":
            if self.jwt_secret == DEV_SECRET or not self.cookie_secure or self.seed_demo_accounts:
                raise ValueError("Production requires a private JWT secret, secure cookies and disabled demo accounts")
            if not self.database_url.startswith(("postgresql://", "postgres://", "postgresql+psycopg://")):
                raise ValueError("Production requires PostgreSQL")
            if any(not origin.startswith("https://") for origin in self.origins):
                raise ValueError("Production frontend origins must use HTTPS")
        if len(self.weights) != 4 or min(self.weights) < 0 or sum(self.weights) != 100:
            raise ValueError("MATCH_WEIGHTS must contain four nonnegative integers totaling 100")
        return self

    @property
    def origins(self):
        return [value.strip().rstrip("/") for value in self.cors_origins.split(",") if value.strip()]

    @property
    def weights(self):
        return tuple(int(value) for value in self.match_weights.split(","))

    @property
    def sqlalchemy_url(self):
        if self.database_url.startswith(("postgresql://", "postgres://")):
            return "postgresql+psycopg://" + self.database_url.split("://", 1)[1]
        return self.database_url


@lru_cache
def settings() -> Settings:
    return Settings()
