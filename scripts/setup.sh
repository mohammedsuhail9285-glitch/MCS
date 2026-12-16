#!/usr/bin/env bash
# Cadence Cycles — one-command local setup
set -euo pipefail
cd "$(dirname "$0")/.."

echo "==> Installing root tools"
npm install --no-audit --no-fund

echo "==> Installing backend dependencies"
npm --prefix backend install --no-audit --no-fund

echo "==> Linking database dependencies (shared Prisma client)"
ln -sfn ../backend/node_modules database/node_modules

if [ ! -f backend/.env ]; then
  cp backend/.env.example backend/.env
  echo "==> Created backend/.env from template"
fi
if [ ! -f frontend/.env.local ]; then
  cp frontend/.env.example frontend/.env.local
  echo "==> Created frontend/.env.local from template"
fi

echo "==> Generating Prisma client"
npm --prefix backend run db:generate

echo "==> Installing frontend dependencies"
npm --prefix frontend install --no-audit --no-fund

echo
echo "==> Next steps"
echo "  1. Start PostgreSQL:      npm run db:start   (leave it running)"
echo "     or set DATABASE_URL in backend/.env to your own PostgreSQL."
echo "  2. Create schema + seed:  npm --prefix backend run db:deploy && npm --prefix backend run db:seed"
echo "  3. Start the app:         npm run dev"
echo
echo "  Storefront: http://localhost:3000"
echo "  API:        http://localhost:4000/api"
echo "  Admin:      http://localhost:3000/admin  (admin@cadencecycles.dev / Admin@12345)"
