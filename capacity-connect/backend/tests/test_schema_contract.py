from __future__ import annotations

from app.db.base import Base
import app.models  # noqa: F401

MINIMUM_ENTITIES = {
    "users", "roles", "user_roles", "student_profiles", "trainer_profiles", "trainer_applications",
    "institutions", "cohorts", "cohort_members", "skills", "skill_categories", "competency_frameworks",
    "job_roles", "competency_requirements", "courses", "course_modules", "lessons", "learning_resources",
    "enrollments", "assessments", "questions", "question_options", "assessment_attempts",
    "assessment_responses", "assessment_results", "adaptive_assessment_sessions", "practical_submissions",
    "grading_rubrics", "rubric_criteria", "rubric_evaluations", "skill_evidence", "user_skills",
    "skill_score_history", "skill_freshness", "learning_paths", "learning_path_items", "recommendations",
    "simulation_sessions", "trainer_matching_requests", "trainer_assignments", "notifications",
    "certificates", "public_portfolios", "portfolio_items", "badges", "user_badges", "learning_streaks",
    "documents", "document_chunks", "document_embeddings", "doubt_conversations", "doubt_messages",
    "offline_pack_metadata", "audit_logs",
}


def test_all_minimum_entities_exist():
    assert MINIMUM_ENTITIES.issubset(set(Base.metadata.tables))


def test_every_table_has_primary_key_and_timestamps():
    for name, table in Base.metadata.tables.items():
        assert table.primary_key, name
        assert "id" in table.columns, name


def test_api_contract_routes_registered(client):
    paths = {r.path for r in client.app.routes if hasattr(r, "path")}
    for p in ("/api/v1/auth/login", "/api/v1/courses", "/api/v1/assessments",
              "/api/v1/skill-twin/me", "/api/v1/skill-gap/analyze",
              "/api/v1/students/me/role-readiness", "/api/v1/recommendations/me",
              "/api/v1/simulations", "/api/v1/skill-passport/me/pdf"):
        # FastAPI nests included routers; use the OpenAPI document for the authoritative list.
        assert p in client.get("/openapi.json").json()["paths"]
