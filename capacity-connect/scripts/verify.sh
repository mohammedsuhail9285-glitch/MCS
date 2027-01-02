#!/usr/bin/env bash
# Stage-gate verification: backend tests, frontend unit tests, strict typecheck and production build.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [ ! -x backend/.venv/bin/python ]; then echo "Run 'make install' first" >&2; exit 1; fi
echo "== Backend: migrations on isolated database =="
PYTHONPATH=backend backend/.venv/bin/python -m pytest backend/tests/test_migrations.py backend/tests/test_postgres_integration.py -q --disable-warnings
echo "== Backend: full Pytest suite =="
PYTHONPATH=backend backend/.venv/bin/python -m pytest backend/tests -q --disable-warnings
echo "== Frontend: unit tests =="
(cd frontend && npm test)
echo "== Frontend: strict TypeScript and production build =="
(cd frontend && npm run build)
echo "== Verification complete =="
