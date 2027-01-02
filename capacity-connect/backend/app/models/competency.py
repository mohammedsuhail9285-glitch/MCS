"""Competency frameworks, skills, job roles and course-skill mappings."""
from __future__ import annotations

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, PKMixin, TimestampMixin


class SkillCategory(Base, PKMixin, TimestampMixin):
    __tablename__ = "skill_categories"
    name: Mapped[str] = mapped_column(String(160), unique=True)
    description: Mapped[str] = mapped_column(Text, default="")


class CompetencyFramework(Base, PKMixin, TimestampMixin):
    __tablename__ = "competency_frameworks"
    name: Mapped[str] = mapped_column(String(200), unique=True)
    description: Mapped[str] = mapped_column(Text, default="")
    version: Mapped[str] = mapped_column(String(30), default="1.0")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Skill(Base, PKMixin, TimestampMixin):
    __tablename__ = "skills"
    code: Mapped[str] = mapped_column(String(60), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(160), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    category_id: Mapped[str | None] = mapped_column(ForeignKey("skill_categories.id", ondelete="SET NULL"), nullable=True, index=True)
    framework_id: Mapped[str | None] = mapped_column(ForeignKey("competency_frameworks.id", ondelete="SET NULL"), nullable=True, index=True)


class JobRole(Base, PKMixin, TimestampMixin):
    __tablename__ = "job_roles"
    title: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    description: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class CompetencyRequirement(Base, PKMixin, TimestampMixin):
    __tablename__ = "competency_requirements"
    __table_args__ = (UniqueConstraint("job_role_id", "skill_id", name="uq_role_skill"),)
    job_role_id: Mapped[str] = mapped_column(ForeignKey("job_roles.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    required_score: Mapped[float] = mapped_column(Float, default=70.0)
    weight: Mapped[float] = mapped_column(Float, default=1.0)


class CourseSkillMapping(Base, PKMixin, TimestampMixin):
    """Declared, auditable mapping used by recommendations and What-If simulations."""
    __tablename__ = "course_skill_mappings"
    __table_args__ = (UniqueConstraint("course_id", "skill_id", name="uq_course_skill"),)
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    projected_gain: Mapped[float] = mapped_column(Float, default=15.0)  # 0..40, declared assumption
    confidence: Mapped[float] = mapped_column(Float, default=0.7)  # 0..1
    evidence_required: Mapped[bool] = mapped_column(Boolean, default=True)
    rationale: Mapped[str] = mapped_column(Text, default="Declared mapping by course owner")
