"""Small in-process sliding-window rate limiter for auth and AI routes."""
from __future__ import annotations

import threading
import time
from collections import defaultdict, deque

from fastapi import Request

from app.core.config import settings
from app.core.errors import AppError

_lock = threading.Lock()
_hits: dict[str, deque[float]] = defaultdict(deque)


def _key(request: Request, bucket: str) -> str:
    client = request.client.host if request.client else "unknown"
    return f"{bucket}:{client}"


def enforce(request: Request, bucket: str, limit: int | None = None) -> None:
    cap = limit or settings.rate_limit_per_minute
    now = time.monotonic()
    key = _key(request, bucket)
    with _lock:
        q = _hits[key]
        while q and q[0] < now - 60:
            q.popleft()
        if len(q) >= cap:
            raise AppError("Too many requests. Please try again shortly.", 429, "rate_limited")
        q.append(now)


def enforce_auth(request: Request) -> None:
    enforce(request, "auth", limit=max(1, settings.rate_limit_per_minute // 4))


def enforce_ai(request: Request) -> None:
    enforce(request, "ai", limit=max(10, settings.rate_limit_per_minute // 6))


def reset() -> None:
    with _lock:
        _hits.clear()
