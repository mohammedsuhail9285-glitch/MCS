from __future__ import annotations

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class CourseIn(BaseModel):
    code: str = Field(min_length=2, max_length=60)
    title: str = Field(min_length=3, max_length=240)
    description: str = ""
    level: str = "beginner"
    estimated_hours: float = Field(default=10, ge=0.5, le=500)
    status: str = "published"


class ModuleIn(BaseModel):
    title: str = Field(min_length=2, max_length=240)
    description: str = ""
    order_index: int = Field(default=0, ge=0)
    estimated_minutes: int = Field(default=60, ge=1)


class LessonIn(BaseModel):
    module_id: str
    title: str = Field(min_length=2, max_length=240)
    content: str = ""
    summary: str = ""
    objectives: list[str] = []
    order_index: int = 0
    duration_minutes: int = 20


class CourseSkillMappingIn(BaseModel):
    skill_id: str
    projected_gain: float = Field(default=15, ge=0, le=40)
    confidence: float = Field(default=0.7, ge=0, le=1)
    rationale: str = "Declared mapping by course owner"


class EnrollmentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    course_id: str
    status: str
    progress_pct: float
    enrolled_at: datetime


class TargetRoleIn(BaseModel):
    job_role_id: str


class JobRoleIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str = ""
    is_active: bool = True


class RequirementIn(BaseModel):
    skill_id: str
    required_score: float = Field(default=70, ge=1, le=100)
    weight: float = Field(default=1.0, gt=0, le=10)


class SkillIn(BaseModel):
    code: str = Field(min_length=2, max_length=60)
    name: str = Field(min_length=2, max_length=160)
    description: str = ""
    category: str = "Technical"
