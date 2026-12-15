# Database Design

* ORM: SQLAlchemy 2 (`Mapped`, `mapped_column`, `DeclarativeBase`).
* Primary keys: UUID (stored as `CHAR(36)` on SQLite through a portable `GUID` TypeDecorator, native `UUID` on PostgreSQL).
* Timestamps: `DateTime(timezone=True)`, always UTC, `server_default=func.now()`.
* JSON: SQLAlchemy `JSON` (JSONB on PostgreSQL where available), no binary blobs in relational tables.
* All foreign keys explicit, with `ondelete` behaviour; unique constraints on natural keys; indexes on all FK and lookup columns.
* Schema changes: Alembic migration `database/migrations/versions/0001_initial_schema.py`, `0002_role_readiness_snapshots.py`, `0003_offline_pack_ownership.py`. Production never calls `create_all`.

## Domains (65 mapped tables; 66 physical tables after Alembic)

| Domain | Tables |
| --- | --- |
| Identity & RBAC | `roles`, `users`, `user_roles`, `student_profiles`, `trainer_profiles`, `trainer_applications`, `institutions`, `cohorts`, `cohort_members`, `refresh_tokens`, `password_reset_tokens` |
| Competency framework | `skill_categories`, `skills`, `competency_frameworks`, `job_roles`, `competency_requirements`, `system_settings` |
| Learning content | `courses`, `course_modules`, `lessons`, `learning_resources`, `course_skill_mappings`, `enrollments`, `lesson_progress` |
| Assessment | `assessments`, `questions`, `question_options`, `assessment_attempts`, `assessment_responses`, `assessment_results`, `adaptive_assessment_sessions` |
| Practical verification | `practical_submissions`, `grading_rubrics`, `rubric_criteria`, `rubric_evaluations`, `rubric_criterion_scores` |
| Skill Twin | `skill_evidence`, `user_skills`, `skill_score_history`, `skill_freshness` |
| Planning & intelligence | `learning_paths`, `learning_path_items`, `recommendations`, `simulation_sessions`, `trainer_expertise`, `trainer_matching_requests`, `trainer_assignments`, `early_intervention_flags` |
| RAG / AI | `documents`, `document_chunks`, `document_embeddings`, `doubt_conversations`, `doubt_messages`, `ai_content_drafts`, `ai_operations` |
| Engagement | `notifications`, `certificates`, `public_portfolios`, `portfolio_items`, `badges`, `user_badges`, `learning_streaks`, `offline_pack_metadata` |
| Governance | `audit_logs` |

## Critical integrity rules

1. `skill_evidence` is **append-only** for a given `(student, skill, source_type, source_id)` — unique constraint prevents repeated grading from farming evidence.
2. `user_skills.verified_score` is derived only from `skill_evidence` rows with `status='verified'`. A learner with zero evidence has **no** `user_skills` row (or a zero row with `evidence_count=0`) and is never counted as "verified" in readiness.
3. `rubric_evaluations.status='draft'` creates **no** evidence; only `final` does. Criterion scores cannot exceed criterion `max_score` (CHECK + Pydantic validation).
4. `assessment_responses` never exposes `question_options.is_correct` to students; the API strips it.
5. `document_chunks.document_id` is scoped to a course; retrieval always filters on `course_id`.
6. `public_portfolios.slug` is a 32+ char `secrets.token_urlsafe` value; `is_active=false` or `revoked_at` makes the public endpoint return 404.
7. `simulation_sessions` has no FK into `user_skills` and no service writes to `user_skills` from it.
8. Audit log records every role-changing, grading, publishing and AI operation.

## Scoring and readiness formulas

See `ai-ml-documentation.md`. Both are pure functions with unit tests using the brief's worked example (Python 80 / Database 70 / Problem Solving 90 required; learner 60 / 70 / 45 → 75.0% with equal weights).

## Vector storage

`document_embeddings.vector` stores a JSON float array by default (portable; cosine similarity in NumPy). If `USE_PGVECTOR=true` and the extension exists, the migration adds a `vector(256)` column and retrieval uses `<=>` ordering; otherwise the fallback is used. This is a documented development fallback, not a silent degradation.

## Seed data

`app/db/seed.py` (invoked via `python -m app.db.seed --demo`) is refused when `APP_ENV=production`. It creates clearly labelled synthetic records: 1 admin, 2 approved trainers, 5 students, 1 institution, 2 cohorts, 10 skills, 6 job roles, 4 courses with modules/lessons, assessments with questions, rubrics, historical verified evidence, learning paths and notifications. `scripts/reset-demo.sh` calls `--reset-demo`, refuses production, and requires the operator to type `RESET`; only demo-owned rows are deleted.

## Current schema verification

`PYTHONPATH=backend backend/.venv/bin/python -c "from app.db.base import Base; import app.models; print(len(Base.metadata.tables))"` reports **65** mapped tables. A migrated SQLite database contains **66** physical tables including `alembic_version`; `test_schema_contract.py`, `test_migrations.py` and `test_postgres_integration.py` verify the schema on SQLite and PostgreSQL 16. The second migration adds `role_readiness_snapshots`; the third adds offline-pack ownership, payload and status columns.

`portfolio_items`, `role_readiness_snapshots`, `ai_operations`, `document_embeddings`, `offline_pack_metadata` and the assessment/evidence tables are all present in the live OpenAPI-backed workflows. No large binary file is stored in a relational table: uploads go to local disk or S3-compatible storage, with metadata and checksums in PostgreSQL.
