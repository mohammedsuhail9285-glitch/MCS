SHELL := /bin/bash
PY := backend/.venv/bin/python
PIP := backend/.venv/bin/pip

.PHONY: install db-upgrade db-seed dev test verify backend frontend clean

install:
	python3 -m venv backend/.venv
	$(PIP) install -q --upgrade pip
	$(PIP) install -q -r backend/requirements.txt
	cd frontend && npm install

db-upgrade:
	PYTHONPATH=backend backend/.venv/bin/alembic -c alembic.ini upgrade head

db-seed:
	PYTHONPATH=backend $(PY) -m app.db.seed --demo

dev:
	bash scripts/dev.sh

backend:
	PYTHONPATH=backend backend/.venv/bin/uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

frontend:
	cd frontend && npm run dev -- --host 0.0.0.0

test:
	bash scripts/verify.sh

verify: test

clean:
	find . -name __pycache__ -type d -prune -exec rm -rf {} +
