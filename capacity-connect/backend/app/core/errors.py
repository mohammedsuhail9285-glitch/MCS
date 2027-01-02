"""Application error types and consistent HTTP responses."""
from __future__ import annotations

from fastapi import Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    def __init__(self, message: str, status_code: int = 400, code: str = "bad_request"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class NotFoundError(AppError):
    def __init__(self, message: str = "Resource not found"):
        super().__init__(message, 404, "not_found")


class ForbiddenError(AppError):
    def __init__(self, message: str = "You do not have permission to perform this action"):
        super().__init__(message, 403, "forbidden")


class UnauthorizedError(AppError):
    def __init__(self, message: str = "Authentication required"):
        super().__init__(message, 401, "unauthorized")


class ConflictError(AppError):
    def __init__(self, message: str = "Resource already exists"):
        super().__init__(message, 409, "conflict")


class ValidationError(AppError):
    def __init__(self, message: str = "Invalid input"):
        super().__init__(message, 422, "validation_error")


async def app_error_handler(_: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message, "code": exc.code})


async def http_error_handler(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"detail": str(exc.detail), "code": "http_error"})


async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    errors = []
    for e in exc.errors():
        loc = ".".join(str(x) for x in e.get("loc", []))
        errors.append({"field": loc, "message": e.get("msg", "invalid"), "type": e.get("type", "")})
    return JSONResponse(status_code=422, content={"detail": "Validation failed", "code": "validation_error", "errors": errors})


async def unhandled_error_handler(_: Request, exc: Exception) -> JSONResponse:
    # Never leak stack traces or internals to clients.
    import logging
    logging.getLogger("capacity_connect").exception("Unhandled error: %s", exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error", "code": "internal_error"})
