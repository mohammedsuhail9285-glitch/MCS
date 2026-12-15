from __future__ import annotations

from pydantic import BaseModel, Field


class SimulationSelection(BaseModel):
    course_id: str | None = None
    module_id: str | None = None
    assessment_id: str | None = None
    label: str = ""


class SimulationIn(BaseModel):
    name: str = Field(default="Learning path", max_length=240)
    selections: list[SimulationSelection] = Field(min_length=1, max_length=20)
    job_role_id: str | None = None


class CompareIn(BaseModel):
    paths: list[list[SimulationSelection]] = Field(min_length=2, max_length=5)
    names: list[str] = []
    job_role_id: str | None = None


class DoubtIn(BaseModel):
    question: str = Field(min_length=3, max_length=1000)
    conversation_id: str | None = None


class DraftIn(BaseModel):
    course_id: str
    document_id: str | None = None
    kind: str = Field(default="mcq", pattern="^(mcq|short_answer|summary|flashcard)$")
    topic: str = Field(default="", max_length=240)


class DraftEditIn(BaseModel):
    payload: dict
    status: str | None = None


class PortfolioPublishIn(BaseModel):
    display_name: str = Field(min_length=2, max_length=200)
    consent: bool = False
    include_skills: bool = True
    include_projects: bool = True
    include_certificates: bool = True
    include_readiness: bool = True


class PortfolioItemIn(BaseModel):
    item_type: str
    ref_id: str = ""
    title: str
    summary: str = ""
    is_approved: bool = True
