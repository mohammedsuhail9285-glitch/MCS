"""Skill Twin, evidence, planning, simulations, matching, intervention, RAG and AI records."""
from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, PKMixin, TimestampMixin, utcnow


class SkillEvidence(Base, PKMixin, TimestampMixin):
    __tablename__ = "skill_evidence"
    __table_args__ = (UniqueConstraint("student_id", "skill_id", "source_type", "source_id", name="uq_evidence_source"),)
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    source_type: Mapped[str] = mapped_column(String(40), index=True)  # assessment | rubric_evaluation | project | manual
    source_id: Mapped[str] = mapped_column(String(80), index=True)
    score: Mapped[float] = mapped_column(Float, default=0.0)
    max_score: Mapped[float] = mapped_column(Float, default=100.0)
    status: Mapped[str] = mapped_column(String(20), default="verified", index=True)
    summary: Mapped[str] = mapped_column(Text, default="")
    verified_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    verified_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class UserSkill(Base, PKMixin, TimestampMixin):
    __tablename__ = "user_skills"
    __table_args__ = (UniqueConstraint("student_id", "skill_id", name="uq_user_skill"),)
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    verified_score: Mapped[float] = mapped_column(Float, default=0.0)
    target_score: Mapped[float] = mapped_column(Float, default=80.0)
    level: Mapped[str] = mapped_column(String(30), default="Foundation")
    evidence_count: Mapped[int] = mapped_column(Integer, default=0)
    last_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    computation: Mapped[dict] = mapped_column(JSON, default=dict)


class SkillScoreHistory(Base, PKMixin):
    __tablename__ = "skill_score_history"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    score: Mapped[float] = mapped_column(Float, default=0.0)
    evidence_count: Mapped[int] = mapped_column(Integer, default=0)
    source_evidence_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    note: Mapped[str] = mapped_column(Text, default="")
    recorded_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class SkillFreshness(Base, PKMixin, TimestampMixin):
    __tablename__ = "skill_freshness"
    __table_args__ = (UniqueConstraint("student_id", "skill_id", name="uq_skill_freshness"),)
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str] = mapped_column(ForeignKey("skills.id", ondelete="CASCADE"), index=True)
    last_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    days_since: Mapped[int] = mapped_column(Integer, default=0)
    needs_refresh: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    recommended_assessment_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    policy: Mapped[str] = mapped_column(Text, default="Freshness flag only; mastery is not decayed automatically")


class LearningPath(Base, PKMixin, TimestampMixin):
    __tablename__ = "learning_paths"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_role_id: Mapped[str | None] = mapped_column(ForeignKey("job_roles.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(240))
    rationale: Mapped[str] = mapped_column(Text, default="")
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class LearningPathItem(Base, PKMixin, TimestampMixin):
    __tablename__ = "learning_path_items"
    path_id: Mapped[str] = mapped_column(ForeignKey("learning_paths.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[str | None] = mapped_column(ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    module_id: Mapped[str | None] = mapped_column(ForeignKey("course_modules.id", ondelete="SET NULL"), nullable=True)
    assessment_id: Mapped[str | None] = mapped_column(ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True)
    skill_id: Mapped[str | None] = mapped_column(ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    order_index: Mapped[int] = mapped_column(Integer, default=0)
    reason: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="suggested")


class Recommendation(Base, PKMixin, TimestampMixin):
    __tablename__ = "recommendations"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(40), index=True)  # course | assessment | reassessment | module
    title: Mapped[str] = mapped_column(String(240))
    explanation: Mapped[str] = mapped_column(Text, default="")
    priority: Mapped[float] = mapped_column(Float, default=0.0)
    skill_id: Mapped[str | None] = mapped_column(ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    course_id: Mapped[str | None] = mapped_column(ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    assessment_id: Mapped[str | None] = mapped_column(ForeignKey("assessments.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="active", index=True)


class SimulationSession(Base, PKMixin):
    __tablename__ = "simulation_sessions"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(240))
    inputs: Mapped[dict] = mapped_column(JSON, default=dict)
    projections: Mapped[dict] = mapped_column(JSON, default=dict)
    baseline_readiness: Mapped[float] = mapped_column(Float, default=0.0)
    projected_readiness: Mapped[float] = mapped_column(Float, default=0.0)
    disclaimer: Mapped[str] = mapped_column(Text, default="Projection only; not a guaranteed outcome. No verified evidence is created.")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class TrainerMatchingRequest(Base, PKMixin, TimestampMixin):
    __tablename__ = "trainer_matching_requests"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    skill_id: Mapped[str | None] = mapped_column(ForeignKey("skills.id", ondelete="SET NULL"), nullable=True)
    course_id: Mapped[str | None] = mapped_column(ForeignKey("courses.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[str] = mapped_column(String(30), default="open")
    created_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)


class TrainerAssignment(Base, PKMixin, TimestampMixin):
    __tablename__ = "trainer_assignments"
    request_id: Mapped[str] = mapped_column(ForeignKey("trainer_matching_requests.id", ondelete="CASCADE"), index=True)
    trainer_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    score: Mapped[float] = mapped_column(Float, default=0.0)
    explanation: Mapped[str] = mapped_column(Text, default="")
    breakdown: Mapped[dict] = mapped_column(JSON, default=dict)
    status: Mapped[str] = mapped_column(String(30), default="suggested")


class EarlyInterventionFlag(Base, PKMixin, TimestampMixin):
    __tablename__ = "early_intervention_flags"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    signal: Mapped[str] = mapped_column(String(60), index=True)
    detail: Mapped[str] = mapped_column(Text, default="")
    recommendation: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="open", index=True)


class Document(Base, PKMixin, TimestampMixin):
    __tablename__ = "documents"
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[str | None] = mapped_column(ForeignKey("lessons.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(240))
    filename: Mapped[str] = mapped_column(String(240))
    mime_type: Mapped[str] = mapped_column(String(120))
    size_bytes: Mapped[int] = mapped_column(Integer, default=0)
    storage_path: Mapped[str] = mapped_column(String(500))
    page_count: Mapped[int] = mapped_column(Integer, default=1)
    checksum: Mapped[str] = mapped_column(String(128), default="")
    status: Mapped[str] = mapped_column(String(30), default="indexed", index=True)
    uploaded_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False)


class DocumentChunk(Base, PKMixin, TimestampMixin):
    __tablename__ = "document_chunks"
    document_id: Mapped[str] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    chunk_index: Mapped[int] = mapped_column(Integer, default=0)
    page_number: Mapped[int] = mapped_column(Integer, default=1)
    text: Mapped[str] = mapped_column(Text)
    token_count: Mapped[int] = mapped_column(Integer, default=0)
    source_label: Mapped[str] = mapped_column(String(300), default="")
    untrusted: Mapped[bool] = mapped_column(Boolean, default=True)
    injection_tags: Mapped[list] = mapped_column(JSON, default=list)


class DocumentEmbedding(Base, PKMixin, TimestampMixin):
    __tablename__ = "document_embeddings"
    chunk_id: Mapped[str] = mapped_column(ForeignKey("document_chunks.id", ondelete="CASCADE"), unique=True, index=True)
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    model: Mapped[str] = mapped_column(String(120), default="local-hash-v1")
    dim: Mapped[int] = mapped_column(Integer, default=256)
    vector: Mapped[list] = mapped_column(JSON, default=list)


class DoubtConversation(Base, PKMixin, TimestampMixin):
    __tablename__ = "doubt_conversations"
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(240), default="Course doubt")


class DoubtMessage(Base, PKMixin):
    __tablename__ = "doubt_messages"
    conversation_id: Mapped[str] = mapped_column(ForeignKey("doubt_conversations.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(20))
    content: Mapped[str] = mapped_column(Text)
    citations: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(40), default="grounded")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class AIContentDraft(Base, PKMixin, TimestampMixin):
    __tablename__ = "ai_content_drafts"
    trainer_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    course_id: Mapped[str] = mapped_column(ForeignKey("courses.id", ondelete="CASCADE"), index=True)
    document_id: Mapped[str | None] = mapped_column(ForeignKey("documents.id", ondelete="SET NULL"), nullable=True)
    kind: Mapped[str] = mapped_column(String(40), index=True)  # mcq | short_answer | summary | flashcard
    payload: Mapped[dict] = mapped_column(JSON, default=dict)
    sources: Mapped[list] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(30), default="draft", index=True)
    is_ai_generated: Mapped[bool] = mapped_column(Boolean, default=True)
    reviewed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    review_note: Mapped[str] = mapped_column(Text, default="")


class AIOperation(Base, PKMixin):
    __tablename__ = "ai_operations"
    kind: Mapped[str] = mapped_column(String(60), index=True)
    actor_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    course_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    model: Mapped[str] = mapped_column(String(120), default="local-deterministic")
    status: Mapped[str] = mapped_column(String(40), default="ok", index=True)
    chunks_retrieved: Mapped[int] = mapped_column(Integer, default=0)
    latency_ms: Mapped[int] = mapped_column(Integer, default=0)
    details: Mapped[dict] = mapped_column(JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class RoleReadinessSnapshot(Base, PKMixin):
    """Persisted recalculation result; updated whenever new verified evidence is recorded."""
    __tablename__ = "role_readiness_snapshots"
    student_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    job_role_id: Mapped[str] = mapped_column(ForeignKey("job_roles.id", ondelete="CASCADE"), index=True)
    readiness_percentage: Mapped[float] = mapped_column(Float, default=0.0)
    result: Mapped[dict] = mapped_column(JSON, default=dict)
    trigger: Mapped[str] = mapped_column(String(120), default="evidence_change")
    calculated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
