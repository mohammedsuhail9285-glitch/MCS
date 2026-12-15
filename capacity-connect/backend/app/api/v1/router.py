"""Versioned API router. All feature modules are registered here."""
from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin, assessments, auth, courses, engagement, portfolio, rag, simulations, skill_twin, trainer,
)

api_router = APIRouter(prefix="/api/v1")
for module in (auth, admin, courses, assessments, skill_twin, simulations, rag, trainer, portfolio, engagement):
    api_router.include_router(module.router)
