#!/usr/bin/env bash
# Local zero-Docker development: run backend and Vite frontend side by side.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [ ! -x backend/.venv/bin/uvicorn ]; then
  echo "Missing Python environment. Run: make install" >&2
  exit 1
fi
if [ ! -f frontend/node_modules/vite/package.json ]; then
  echo "Missing frontend dependencies. Run: make install" >&2
  exit 1
fi
export APP_ENV=development DEMO_MODE=true PYTHONPATH=backend
export RATE_LIMIT_PER_MINUTE="${RATE_LIMIT_PER_MINUTE:-1000}"
PYTHONPATH=backend backend/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!
(cd frontend && npm run dev -- --host 0.0.0.0) &
FRONTEND_PID=$!
trap 'kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true' EXIT INT TERM
wait
