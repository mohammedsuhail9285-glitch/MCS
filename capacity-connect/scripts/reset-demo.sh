#!/usr/bin/env bash
# Explicit, development-only reset of demo-owned rows. Never runs in production.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
if [ "${APP_ENV:-development}" = "production" ]; then
  echo "ERROR: refusing to reset demo data in production" >&2; exit 1
fi
read -r -p "Reset ONLY demo-owned rows in the local development database? [type RESET]: " CONFIRM
if [ "$CONFIRM" != "RESET" ]; then echo "Cancelled"; exit 0; fi
PYTHONPATH=backend backend/.venv/bin/python -m app.db.seed --reset-demo
