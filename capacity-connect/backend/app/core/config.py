"""Central configuration. Production startup validation is intentionally strict."""
from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT = Path(__file__).resolve().parents[3]  # capacity-connect/


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(str(ROOT / ".env"), str(ROOT / "backend" / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "CAPACITY CONNECT 2.0"
    app_env: str = Field(default="development")
    demo_mode: bool = True
    secret_key: str = "change-me-in-production-to-a-long-random-value-at-least-32-chars"
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    database_url: str = "sqlite:///./capacity_connect.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    access_token_minutes: int = 15
    refresh_token_days: int = 14
    rate_limit_per_minute: int = 120

    storage_backend: str = "local"
    local_storage_dir: str = "./storage"
    max_upload_bytes: int = 10 * 1024 * 1024
    s3_endpoint: str = ""
    s3_bucket: str = ""
    s3_access_key: str = ""
    s3_secret_key: str = ""
    s3_region: str = "ap-south-1"

    rag_embedding_backend: str = "local-hash"
    rag_embedding_dim: int = 256
    rag_chunk_words: int = 180
    rag_chunk_overlap: int = 30
    rag_top_k: int = 4
    rag_min_similarity: float = 0.12
    llm_provider: str = "none"
    llm_api_key: str = ""
    llm_model: str = ""
    llm_base_url: str = ""
    sentence_transformers_model: str = "all-MiniLM-L6-v2"
    use_pgvector: bool = False

    email_backend: str = "log"
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    email_from: str = "noreply@capacityconnect.local"
    public_base_url: str = "http://localhost:5173"

    demo_student_email: str = "demo.student@capacityconnect.dev"
    demo_student_password: str = "Demo@Student123"
    demo_trainer_email: str = "demo.trainer@capacityconnect.dev"
    demo_trainer_password: str = "Demo@Trainer123"
    demo_admin_email: str = "demo.admin@capacityconnect.dev"
    demo_admin_password: str = "Demo@Admin123"

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() == "production"

    @property
    def is_demo_enabled(self) -> bool:
        return self.demo_mode and not self.is_production

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def storage_path(self) -> Path:
        p = Path(self.local_storage_dir)
        if not p.is_absolute():
            p = Path.cwd() / p
        p.mkdir(parents=True, exist_ok=True)
        return p

    @field_validator("app_env")
    @classmethod
    def _env_ok(cls, v: str) -> str:
        if v.strip().lower() not in {"development", "testing", "production"}:
            raise ValueError("APP_ENV must be development, testing or production")
        return v.strip().lower()

    def validate_production(self) -> None:
        """Fail fast on insecure production configuration (never silent)."""
        if not self.is_production:
            return
        problems: list[str] = []
        if self.demo_mode:
            problems.append("DEMO_MODE must be false in production")
        if len(self.secret_key) < 32 or self.secret_key.startswith("change-me"):
            problems.append("SECRET_KEY must be a strong, unique 32+ character value")
        if self.database_url.startswith("sqlite"):
            problems.append("DATABASE_URL must be PostgreSQL in production")
        if "*" in self.cors_list or not self.cors_list:
            problems.append("CORS_ORIGINS must be an explicit allowlist in production")
        if self.storage_backend not in {"local", "s3"}:
            problems.append("STORAGE_BACKEND invalid")
        if problems:
            raise RuntimeError("Insecure production configuration: " + "; ".join(problems))


@lru_cache
def get_settings() -> Settings:
    s = Settings()
    s.validate_production()
    return s


settings = get_settings()

# Test harnesses set DATABASE_URL before importing the app.
if os.environ.get("DATABASE_URL"):
    settings.database_url = os.environ["DATABASE_URL"]
