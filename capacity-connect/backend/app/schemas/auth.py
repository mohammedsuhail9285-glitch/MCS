from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.core.security import hash_password  # noqa: F401  (keeps hashing import discoverable)


def _strong(v: str) -> str:
    if len(v) < 8 or len(v) > 128:
        raise ValueError("Password must be 8–128 characters")
    if not any(c.isalpha() for c in v) or not any(c.isdigit() for c in v):
        raise ValueError("Password must contain letters and numbers")
    return v


class RegisterIn(BaseModel):
    email: EmailStr
    password: str
    full_name: str = Field(min_length=2, max_length=200)
    phone: str = Field(default="", max_length=40)
    locale: Literal["en", "ta", "hi"] = "en"
    institution_code: str | None = None

    @field_validator("password")
    @classmethod
    def pw(cls, v: str) -> str:
        return _strong(v)


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshIn(BaseModel):
    refresh_token: str = Field(min_length=10)


class TokenOut(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: "UserOut"


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    email: str
    full_name: str
    phone: str = ""
    locale: str = "en"
    status: str
    is_demo: bool = False
    roles: list[str] = []
    created_at: datetime | None = None


class ProfileUpdateIn(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=200)
    phone: str | None = Field(default=None, max_length=40)
    locale: Literal["en", "ta", "hi"] | None = None
    display_name: str | None = Field(default=None, max_length=200)
    bio: str | None = None
    onboarding_completed: bool | None = None


class ForgotPasswordIn(BaseModel):
    email: EmailStr


class ResetPasswordIn(BaseModel):
    token: str
    password: str

    @field_validator("password")
    @classmethod
    def pw(cls, v: str) -> str:
        return _strong(v)


class DemoAccountOut(BaseModel):
    role: str
    label: str
    email: str
    password: str


class DemoAccountsOut(BaseModel):
    enabled: bool
    accounts: list[DemoAccountOut]
    notice: str
