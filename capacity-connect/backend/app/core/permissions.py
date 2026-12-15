"""API-level authentication and role/resource authorization."""
from __future__ import annotations

from dataclasses import dataclass, field

from fastapi import Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError, NotFoundError, UnauthorizedError
from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.identity import Role, User, UserRole
from app.models.learning import Course, Enrollment

ROLE_STUDENT, ROLE_TRAINER, ROLE_ADMIN = "student", "trainer", "admin"


@dataclass
class CurrentUser:
    user: User
    roles: list[str] = field(default_factory=list)

    @property
    def id(self) -> str:
        return self.user.id

    @property
    def email(self) -> str:
        return self.user.email

    @property
    def full_name(self) -> str:
        return self.user.full_name

    @property
    def is_admin(self) -> bool:
        return ROLE_ADMIN in self.roles

    @property
    def is_trainer(self) -> bool:
        return ROLE_TRAINER in self.roles

    @property
    def is_student(self) -> bool:
        return ROLE_STUDENT in self.roles

    def has(self, *roles: str) -> bool:
        return any(r in self.roles for r in roles)


def get_roles(db: Session, user_id: str) -> list[str]:
    rows = db.execute(
        select(Role.name).join(UserRole, UserRole.role_id == Role.id).where(UserRole.user_id == user_id)
    ).scalars().all()
    return list(rows)


def get_current_user(request: Request, db: Session = Depends(get_db)) -> CurrentUser:
    header = request.headers.get("Authorization", "")
    if not header.lower().startswith("bearer "):
        raise UnauthorizedError("Missing bearer token")
    payload = decode_access_token(header[7:].strip())
    user = db.get(User, payload.get("sub"))
    if not user or user.status != "active":
        raise UnauthorizedError("Account is not active")
    return CurrentUser(user=user, roles=get_roles(db, user.id))


def require_roles(*roles: str):
    def dependency(ctx: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not ctx.has(*roles):
            raise ForbiddenError(f"Requires role: {' or '.join(roles)}")
        return ctx
    return dependency


require_student = require_roles(ROLE_STUDENT)
require_trainer = require_roles(ROLE_TRAINER, ROLE_ADMIN)
require_admin = require_roles(ROLE_ADMIN)
require_any = require_roles(ROLE_STUDENT, ROLE_TRAINER, ROLE_ADMIN)


def require_course_access(db: Session, ctx: CurrentUser, course_id: str) -> Course:
    course = db.get(Course, course_id)
    if not course:
        raise NotFoundError("Course not found")
    if ctx.is_admin:
        return course
    if ctx.is_trainer and course.trainer_id == ctx.id:
        return course
    if ctx.is_student:
        enrolled = db.execute(
            select(Enrollment.id).where(
                Enrollment.course_id == course_id, Enrollment.student_id == ctx.id, Enrollment.status == "active"
            )
        ).first()
        if enrolled:
            return course
    raise ForbiddenError("You do not have access to this course")


def require_course_owner(db: Session, ctx: CurrentUser, course_id: str) -> Course:
    course = db.get(Course, course_id)
    if not course:
        raise NotFoundError("Course not found")
    if not ctx.is_admin and course.trainer_id != ctx.id:
        raise ForbiddenError("Only the course owner or an administrator may modify this course")
    return course


def require_self_or_admin(ctx: CurrentUser, target_user_id: str) -> None:
    if ctx.id != target_user_id and not ctx.is_admin:
        raise ForbiddenError("You may only access your own records")
