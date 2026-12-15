# Future Scope

* Verify the official SIH problem statement (not supplied) and re-validate the requirements map.
* Replace the in-process rate limiter with Redis-backed limiting for multi-instance deployments.
* Semantic embeddings via `sentence-transformers` + pgvector HNSW indexes when the extension is available; evaluation harness with a labelled course QA set (no synthetic accuracy claims today).
* Optional LLM provider adapters (OpenAI-compatible, Ollama) with token budgeting, streaming answers and human review workflows.
* Real SMTP delivery, notification digests and push notifications.
* SCORM / LTI interoperability, institution SSO (SAML/OIDC), bulk CSV import of competencies.
* Richer adaptive engine (item-response theory) once enough real response data exists — explicitly not faked in this version.
* Mobile app / PWA install flow, background sync for offline packs, and a sync conflict-resolution UI.
* Certificate anchoring (hash registry), employer verification API with scoped tokens.
* Row-level security in PostgreSQL, encrypted backups, key rotation and SOC2-style operational controls.
* Full Tamil/Hindi translation of *course materials* (only UI strings are translated today).
* Execute `docker compose up --build` on a machine with Docker; review startup logs and browser preview.
* Complete Tamil/Hindi dictionaries and add automated locale snapshot tests; translate uploaded course materials when configured.
* Add axe-core accessibility audit, mobile viewport matrix, load/stress benchmark and SAST scan to CI.
* Provide a production multi-stage frontend image and same-origin static deployment instead of the Vite dev server in Compose.
