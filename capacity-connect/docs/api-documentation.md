# API Documentation (v1)

Generated from the live FastAPI OpenAPI schema. Base path `/api/v1`. JSON request/response unless a route returns `application/pdf`, `text/csv`, or a file download. All protected routes require `Authorization: Bearer <access_token>`. Errors use `{"detail": "...", "code": "..."}`; validation errors are 422, authorization failures 403, missing resources 404.

## Public / system endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | liveness, environment and database kind |
| GET | `/config` | feature flags only (no secrets) |
| GET | `/api/v1/config` | SPA-compatible alias of `/config` |
| GET | `/docs`, `/redoc`, `/openapi.json` | interactive and machine-readable API contracts |
| GET | `/api/v1/auth/demo/accounts` | development-only Quick Demo Login accounts; 404 in production |
| POST | `/api/v1/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/password/forgot`, `/auth/password/reset` | public authentication and recovery |
| POST | `/api/v1/public/contact` | validated public contact message, persisted for admin review |
| GET | `/api/v1/public/portfolios/{slug}` | read-only, consented portfolio; 404 after revocation |
| GET | `/api/v1/certificates/verify/{code}` | public certificate verification |
| GET | `/api/v1/public/passports/{verification_id}` | Skill Passport verification metadata |

## Authentication contract

* `POST /auth/login` and `/auth/register` return `{access_token, refresh_token, token_type, expires_in, user}`.
* Access JWTs are short lived; refresh tokens are opaque, hashed at rest, rotated on use and revoked on logout. Reuse detection revokes the active token family.
* `GET/PATCH /auth/me` returns/patches the authenticated user. Pydantic v2 validates input; frontend forms use Zod.
* Role dependencies (`require_student`, `require_trainer`, `require_admin`, `require_any`) are enforced in the API, never only in the SPA.
* A request transaction middleware commits successful `/api/v1` requests, rolls back 4xx/5xx and exceptions, and closes the session in `finally`.

## Route inventory

| Methods | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/admin/ai-operations` | Ai Operations |
| GET | `/api/v1/admin/analytics` | Analytics |
| GET | `/api/v1/admin/audit-logs` | Audit Logs |
| GET | `/api/v1/admin/certificates` | List Certificates |
| POST | `/api/v1/admin/certificates/issue` | Issue Certificate |
| GET, POST | `/api/v1/admin/competencies` | Competencies |
| GET, PUT | `/api/v1/admin/settings` | Get Settings |
| GET | `/api/v1/admin/trainer-applications` | Applications |
| POST | `/api/v1/admin/trainer-applications/{application_id}/approve` | Approve Application |
| POST | `/api/v1/admin/trainer-applications/{application_id}/reject` | Reject Application |
| GET | `/api/v1/admin/users` | List Users |
| PATCH | `/api/v1/admin/users/{user_id}` | Update User |
| GET, POST | `/api/v1/assessments` | List Assessments |
| GET | `/api/v1/assessments/{assessment_id}` | Get Assessment |
| PUT | `/api/v1/assessments/{assessment_id}/adaptive-rules` | Set Adaptive Rules |
| POST | `/api/v1/assessments/{assessment_id}/attempts` | Create Attempt |
| GET | `/api/v1/assessments/{assessment_id}/history` | Assessment History |
| POST | `/api/v1/assessments/{assessment_id}/rubric` | Create Rubric |
| POST | `/api/v1/assessments/{assessment_id}/submissions` | Create Submission |
| GET | `/api/v1/attempts/{attempt_id}` | Get Attempt |
| POST | `/api/v1/attempts/{attempt_id}/answer` | Answer |
| GET | `/api/v1/attempts/{attempt_id}/next-question` | Get Next Question |
| GET | `/api/v1/attempts/{attempt_id}/result` | Attempt Result |
| POST | `/api/v1/attempts/{attempt_id}/submit` | Submit |
| GET | `/api/v1/auth/demo/accounts` | Demo Accounts |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/logout` | Logout |
| GET, PATCH | `/api/v1/auth/me` | Me |
| POST | `/api/v1/auth/password/forgot` | Forgot Password |
| POST | `/api/v1/auth/password/reset` | Reset Password |
| POST | `/api/v1/auth/refresh` | Refresh |
| POST | `/api/v1/auth/register` | Register |
| GET | `/api/v1/certificates/me` | My Certificates |
| GET | `/api/v1/certificates/verify/{code}` | Verify Certificate |
| GET | `/api/v1/certificates/{certificate_id}/pdf` | Certificate Pdf |
| GET, POST | `/api/v1/courses` | List Courses |
| GET, PUT | `/api/v1/courses/{course_id}` | Get Course |
| POST, GET | `/api/v1/courses/{course_id}/documents` | Upload Document |
| POST | `/api/v1/courses/{course_id}/doubt-assistant` | Doubt Assistant |
| POST | `/api/v1/courses/{course_id}/enroll` | Enroll |
| POST | `/api/v1/courses/{course_id}/lessons` | Add Lesson |
| POST | `/api/v1/courses/{course_id}/modules` | Add Module |
| GET | `/api/v1/courses/{course_id}/progress` | Course Progress |
| POST | `/api/v1/courses/{course_id}/resources` | Add Resource |
| GET, PUT | `/api/v1/courses/{course_id}/skill-map` | Get Skill Map |
| GET | `/api/v1/documents/{document_id}/download` | Download Document |
| GET | `/api/v1/doubt/conversations` | Conversations |
| GET | `/api/v1/doubt/conversations/{conversation_id}` | Conversation Detail |
| GET | `/api/v1/enrollments/me` | My Enrollments |
| GET | `/api/v1/gamification/me` | Gamification |
| GET | `/api/v1/gamification/me/badges` | My Badges |
| GET, POST | `/api/v1/job-roles` | List Job Roles |
| PUT | `/api/v1/job-roles/{role_id}/requirements` | Set Requirements |
| GET | `/api/v1/learning-paths/me` | My Learning Paths |
| POST | `/api/v1/lessons/{lesson_id}/complete` | Complete Lesson |
| GET | `/api/v1/notifications/me` | My Notifications |
| POST | `/api/v1/notifications/read-all` | Mark All Read |
| POST | `/api/v1/notifications/{notification_id}/read` | Mark Read |
| GET, POST | `/api/v1/offline-packs` | List Packs |
| GET | `/api/v1/offline-packs/{pack_id}/download` | Download Pack |
| POST | `/api/v1/offline-packs/{pack_id}/sync` | Sync Pack |
| GET | `/api/v1/portfolios/me` | My Portfolio |
| PATCH | `/api/v1/portfolios/me/items` | Update Items |
| POST | `/api/v1/portfolios/me/publish` | Publish |
| POST | `/api/v1/portfolios/me/revoke` | Revoke |
| POST | `/api/v1/public/contact` | Contact Message |
| GET | `/api/v1/public/passports/{verification_id}` | Verify Passport |
| GET | `/api/v1/public/portfolios/{slug}` | Public Portfolio |
| GET | `/api/v1/recommendations/me` | My Recommendations |
| POST | `/api/v1/recommendations/refresh` | Refresh Recommendations |
| GET | `/api/v1/resources/{resource_id}/download` | Download Resource |
| GET | `/api/v1/rubrics/{rubric_id}` | Get Rubric |
| POST | `/api/v1/simulations` | Create Simulation |
| GET | `/api/v1/simulations/` | List Simulations |
| GET | `/api/v1/simulations/catalogue` | Catalogue |
| POST | `/api/v1/simulations/compare` | Compare |
| GET | `/api/v1/simulations/{simulation_id}` | Get Simulation |
| POST | `/api/v1/skill-gap/analyze` | Analyze |
| GET | `/api/v1/skill-gap/me` | My Gaps |
| GET | `/api/v1/skill-passport/me/pdf` | Skill Passport Pdf |
| GET | `/api/v1/skill-twin/me` | Skill Twin |
| GET | `/api/v1/skill-twin/me/evidence` | Evidence |
| GET | `/api/v1/skill-twin/me/history` | History |
| GET | `/api/v1/skill-twin/me/radar` | Radar |
| GET | `/api/v1/skills` | List Skills |
| GET | `/api/v1/skills/me/freshness` | My Freshness |
| POST | `/api/v1/skills/{skill_id}/reassess` | Request Reassessment |
| GET | `/api/v1/students/me/role-readiness` | Role Readiness |
| PUT | `/api/v1/students/me/target-role` | Set Target Role |
| GET | `/api/v1/submissions` | List Submissions |
| POST | `/api/v1/submissions/{submission_id}/evaluate` | Evaluate |
| GET | `/api/v1/submissions/{submission_id}/file` | Download Submission |
| POST | `/api/v1/trainer-applications` | Apply For Trainer |
| GET | `/api/v1/trainer/cohorts` | Cohorts |
| GET | `/api/v1/trainer/cohorts/{cohort_id}/heatmap` | Cohort Heatmap |
| POST, GET | `/api/v1/trainer/content-drafts` | Create Content Draft |
| PATCH | `/api/v1/trainer/content-drafts/{draft_id}` | Edit Draft |
| POST | `/api/v1/trainer/content-drafts/{draft_id}/approve` | Approve Draft |
| POST | `/api/v1/trainer/content-drafts/{draft_id}/reject` | Reject Draft |
| GET | `/api/v1/trainer/dashboard` | Dashboard |
| GET | `/api/v1/trainer/heatmap` | All Heatmap |
| GET | `/api/v1/trainer/heatmap/export` | Export Heatmap |
| GET | `/api/v1/trainer/interventions` | Interventions |
| POST | `/api/v1/trainer/matching/requests` | Create Matching Request |
| GET | `/api/v1/trainer/matching/requests/{request_id}` | Matching Results |
| GET | `/api/v1/trainer/students/{student_id}/skill-twin` | Student Skill Twin |

## Important payloads

* `PUT /students/me/target-role`: `{"job_role_id": "<uuid>"}` → recalculates and persists a readiness snapshot.
* `POST /attempts/{id}/answer`: `{"question_id":"...","selected_option_ids":["..."],"text_answer":""}`. Answer keys are never returned to students.
* `POST /submissions/{id}/evaluate`: `{"status":"draft|final","scores":[{"criterion_id":"...","score":0,"feedback":""}],"feedback":""}`. Only `final` creates verified evidence.
* `POST /simulations`: `{"name":"...","selections":[{"course_id":"...","module_id":null,"assessment_id":null}],"job_role_id":null}`. Projections never modify verified records.
* `POST /courses/{id}/doubt-assistant`: `{"question":"...","conversation_id":null}` → grounded answer with page citations, or `insufficient_context`.
* `POST /portfolios/me/publish`: explicit `consent: true`, display name and include flags. Revocation makes the public URL 404.
* `POST /offline-packs/{id}/sync`: `{"completed_lesson_ids":["..."]}` → validates lesson IDs, updates progress only, creates **zero** verified evidence.

## Invariants enforced by the API

* Skill Twin and readiness use only eligible verified evidence; missing evidence has zero attainment.
* Draft rubric evaluations do not create evidence; re-finalisation replaces the prior evaluation evidence instead of duplicating it.
* What-If simulations are read-only with respect to `skill_evidence`, `user_skills`, score history and readiness snapshots.
* RAG retrieval is course-scoped and document access is checked against enrolment or course ownership.
* Public portfolio responses contain only student-approved items and no assessment answers.
* Rate limiting applies to authentication and AI endpoints; audit logs record security- and evidence-changing actions.

See `docs/testing.md` for the automated integration tests that exercise these contracts.
