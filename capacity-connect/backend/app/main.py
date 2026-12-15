"""CAPACITY CONNECT 2.0 — FastAPI application entry point."""
from __future__ import annotations

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.errors import (
    AppError, app_error_handler, http_error_handler, unhandled_error_handler,
    validation_error_handler,
)
from app.db.session import SessionLocal


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings.validate_production()
    if not settings.is_production:
        # Roles are reference data; no destructive schema generation in production.
        from app.db.bootstrap import ensure_roles
        from app.db.session import SessionLocal
        db = SessionLocal()
        try:
            ensure_roles(db)
            db.commit()
        finally:
            db.close()
    yield


app = FastAPI(
    title="CAPACITY CONNECT 2.0 API",
    version="2.0.0",
    description="Evidence-based Skill Twin, adaptive learning and competency intelligence.",
    docs_url="/docs", redoc_url="/redoc", openapi_url="/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_exception_handler(AppError, app_error_handler)
app.add_exception_handler(StarletteHTTPException, http_error_handler)
app.add_exception_handler(RequestValidationError, validation_error_handler)
app.add_exception_handler(Exception, unhandled_error_handler)


@app.middleware("http")
async def request_transaction(request: Request, call_next):
    """One transaction per API request: commit on success, roll back on failure."""
    if not request.url.path.startswith("/api/v1"):
        response = await call_next(request)
    else:
        db = SessionLocal()
        request.state.db = db
        try:
            response = await call_next(request)
            if response.status_code < 400:
                db.commit()
            else:
                db.rollback()
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.get("/health", tags=["system"])
def health():
    return {"status": "ok", "app": settings.app_name, "env": settings.app_env,
            "database": "postgresql" if settings.database_url.startswith("postgresql") else "sqlite",
            "demo_mode": settings.is_demo_enabled}


@app.get("/config", tags=["system"])
@app.get("/api/v1/config", include_in_schema=False)
def public_config():
    """Feature flags only — never secrets or credentials."""
    return {
        "app_env": settings.app_env,
        "demo_enabled": settings.is_demo_enabled,
        "llm_enabled": settings.llm_provider != "none" and bool(settings.llm_api_key),
        "rag_mode": "llm_grounded" if settings.llm_provider != "none" and settings.llm_api_key else "retrieval_only",
        "embedding_backend": settings.rag_embedding_backend,
        "languages": ["en", "ta", "hi"],
        "freshness_threshold_days": 90,
    }


app.include_router(api_router)

# Production: serve the built SPA from the same origin (Vite proxies /api/v1 in dev).
DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if DIST.exists():
    app.mount("/", StaticFiles(directory=str(DIST), html=True), name="spa")
