# Known Issues & Honest Limitations

**Last updated:** 2026-12-15. No unresolved critical security, persistence, RBAC, evidence-integrity or RAG-isolation defect is known from the executed regression suite. The following limitations are explicit and are not reported as passes.

| ID | Issue | Impact / mitigation |
| --- | --- | --- |
| K1 | **Official SIH problem statement was not supplied.** ID, title, sponsor, official mandatory requirements and judging criteria could not be verified. | `official-requirements.md` labels R1–R34 brief-derived; no official facts were invented. User must supply PDF/ID/URL for re-validation. |
| K2 | Local sandbox Python is 3.11.2; brief requests 3.12+. | Code is 3.11-compatible and targets 3.12+; backend Dockerfile uses `python:3.12-slim`. |
| K3 | `docker`, `psql` and a system PostgreSQL service are not on PATH in this sandbox. | PostgreSQL 16 was verified through the `pgserver` wheel in `test_postgres_integration.py`; Docker Compose files were reviewed but not built/started. |
| K4 | pgvector extension is not installed locally. | Documented JSON-vector fallback with NumPy cosine similarity; `USE_PGVECTOR=true` enables pgvector where available. |
| K5 | `sentence-transformers` / torch are not installed. | Deterministic local hashed embeddings work offline; semantic embeddings are opt-in. |
| K6 | No LLM credentials configured. | RAG returns `retrieval_only` with verbatim cited excerpts; content drafts are extractive and clearly labelled; no fabricated answer or prediction. |
| K7 | Email not configured. | Password recovery uses a secure token workflow with a development log transport and dev-only reset link; production requires SMTP. |
| K8 | Rate limiting is in-process. | Adequate for single-process local/demo use; Redis-backed limiting is future scope. |
| K9 | Demo seed data is synthetic. | Clearly labelled `DEMO`, disabled in production, never used to claim real-world AI accuracy; reset script requires explicit `RESET` confirmation. |
| K10 | Tamil and Hindi UI dictionaries are partial; missing keys fall back to English. | Selector, persistence, locale-aware number/date formatting and Tamil/Devanagari font stack are implemented; full dictionary expansion is future scope. |
| K11 | Course materials remain in their original language. | Translation of uploaded PDFs/text is not configured; UI localisation is separate. |
| K12 | Playwright CDN is blocked in this sandbox. | Browser E2E was executed with a local Chromium 158 executable and `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`; standard `npx playwright install chromium` works on unrestricted machines. |
| K13 | Docker-based local startup not executed here. | `docker` unavailable. Compose Vite proxy target was corrected to `http://backend:8000`; local `scripts/dev.sh` startup and production build were verified. |
| K14 | No automated accessibility score, mobile-device matrix, load/stress benchmark or SAST scan. | Semantic markup, focus styles, responsive Tailwind layouts and desktop browser E2E are verified; additional audits are future scope. |
| K15 | Existing Cadence Cycles app remains at repository root. | Deliberate preservation. Delivered ZIP contains only the additive `capacity-connect/` tree. |
| K16 | Frontend `dist/`, `node_modules/`, `.venv/`, generated SQLite DB, uploads and test reports are excluded from the ZIP. | Source delivery; build/install commands are documented. FastAPI serves `frontend/dist` when built. |
| K17 | No commit, push or deployment performed. | Authorization was not given; all work remains on the active branch for review. |
