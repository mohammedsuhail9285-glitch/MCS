# Security & Privacy

| Concern | Implementation |
| --- | --- |
| Password storage | Argon2id via `argon2-cffi` (`PasswordHasher`), per-hash salt; no MD5/SHA/bcrypt fallback in production |
| Tokens | HS256 JWT access (15 min) with `sub`, `roles`, `jti`, `exp`; opaque 256-bit refresh tokens stored hashed (SHA-256) in `refresh_tokens`, rotated on every use, previous token revoked, reuse detection revokes the family |
| Logout | revokes the presented refresh token and its active descendants |
| RBAC | `require_student`, `require_trainer`, `require_admin` and `require_any` dependencies on protected routes; no frontend-only gating |
| Resource ownership | students can only read their own attempts/evidence/submissions/portfolio/notifications; trainers only their courses/cohorts/submissions; admins broad but audited |
| Input validation | Pydantic v2 schemas on every body/query; Zod on every frontend form; multipart MIME + magic-byte + size checks |
| Injection | SQLAlchemy parameterised queries only; no string SQL; retrieved document text is untrusted data, never executed |
| Uploads | random storage keys, no user-controlled paths, extension allowlist, size cap, stored outside the web root; uploaded code is never executed |
| CORS | explicit allowlist from `CORS_ORIGINS`; wildcard rejected in production |
| Rate limiting | in-process sliding window (`RATE_LIMIT_PER_MINUTE`) on auth and AI routes; 429 on excess |
| Audit | `audit_logs` for login, role changes, grading, publishing, revocation, drafts, AI operations; admin-only read |
| Portfolio privacy | explicit `consent_at`, `secrets.token_urlsafe(32)` slug, `is_active` + `revoked_at`, only approved items, no answers/private evidence, 404 after revocation |
| RAG isolation | course-scoped retrieval + enrolment/ownership checks; untrusted-content tagging; no cross-course leakage |
| Secrets | never logged or returned; `/config` exposes only feature flags; `.env` ignored |
| Production hardening | startup validation rejects `APP_ENV=production` with weak/default `SECRET_KEY`, SQLite URL, `DEMO_MODE=true`, wildcard CORS, or demo endpoints; secure cookies recommended behind TLS |
| Error handling | global handlers return sanitised messages; stack traces only in server logs |
| Student data in AI requests | no private data is sent to any external model by default; LLM is off unless explicitly configured by an administrator |

Threats explicitly out of scope for this local build: distributed rate limiting (single-process in-memory limiter), hardware-backed key storage, multi-region backups. See `KNOWN_ISSUES.md`.

## Verified controls (2026-12-15)

`test_security.py`, `test_rbac.py`, `test_demo_mode.py`, `test_portfolio.py`, `test_rag.py`, `test_simulation.py` and `test_passport_certificates.py` are included in the 94-test backend regression. They verify production configuration rejection, refresh-token rotation/reuse detection, rate limiting, resource ownership, hidden answer keys, portfolio revocation, course-isolated retrieval, prompt-injection containment, read-only simulations and real PDF data. The public `/api/v1/config` alias returns feature flags only and is covered by `test_demo_mode.py`. No skipped security test is reported as passed.

Threats out of scope for this local build: distributed rate limiting, hardware-backed key storage, multi-region backups, SAST scan and load testing. See `KNOWN_ISSUES.md`.
