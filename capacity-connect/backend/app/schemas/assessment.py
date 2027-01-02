from __future__ import annotations

from pydantic import BaseModel, Field


class OptionIn(BaseModel):
    label: str = Field(min_length=1, max_length=500)
    is_correct: bool = False
    order_index: int = 0


class QuestionIn(BaseModel):
    prompt: str = Field(min_length=3)
    type: str = Field(default="mcq", pattern="^(mcq|multi_select|true_false|short_answer)$")
    difficulty: int = Field(default=3, ge=1, le=5)
    points: float = Field(default=10, gt=0, le=100)
    skill_id: str | None = None
    hint: str = ""
    explanation: str = ""
    options: list[OptionIn] = []


class AssessmentIn(BaseModel):
    course_id: str | None = None
    module_id: str | None = None
    title: str = Field(min_length=3, max_length=240)
    description: str = ""
    type: str = Field(default="quiz", pattern="^(quiz|practical|project|adaptive_quiz)$")
    pass_score: float = Field(default=60, ge=0, le=100)
    max_attempts: int = Field(default=3, ge=1, le=20)
    duration_minutes: int = Field(default=45, ge=1, le=600)
    adaptive_enabled: bool = False
    config: dict = {}
    questions: list[QuestionIn] = []


class RubricCriterionIn(BaseModel):
    name: str = Field(min_length=2, max_length=200)
    description: str = ""
    max_score: float = Field(default=20, gt=0, le=100)
    weight: float = Field(default=1, gt=0, le=10)
    skill_id: str | None = None


class RubricIn(BaseModel):
    name: str = Field(min_length=2, max_length=240)
    description: str = ""
    criteria: list[RubricCriterionIn]


class AnswerIn(BaseModel):
    question_id: str
    selected_option_ids: list[str] = []
    text_answer: str = Field(default="", max_length=4000)


class CriterionScoreIn(BaseModel):
    criterion_id: str
    score: float = Field(ge=0)
    feedback: str = ""


class EvaluateIn(BaseModel):
    status: str = Field(default="draft", pattern="^(draft|final)$")
    scores: list[CriterionScoreIn]
    feedback: str = ""
