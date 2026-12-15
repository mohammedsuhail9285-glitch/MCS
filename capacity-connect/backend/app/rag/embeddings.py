"""Deterministic local embeddings (offline) with optional sentence-transformers backend."""
from __future__ import annotations

import hashlib
import math
import re
from functools import lru_cache
from typing import Iterable

import numpy as np

from app.core.config import settings

TOKEN_RE = re.compile(r"[a-z0-9\u0B80-\u0BFF\u0900-\u097F]+")


def tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


def _feature(token: str, dim: int) -> tuple[int, float]:
    h = hashlib.blake2b(token.encode("utf-8"), digest_size=8).digest()
    idx = int.from_bytes(h[:4], "big") % dim
    sign = 1.0 if h[4] % 2 == 0 else -1.0
    return idx, sign


def local_hash_embed(text: str, dim: int | None = None) -> list[float]:
    """Signed feature hashing with sublinear term frequency; L2-normalised, fully reproducible."""
    d = dim or settings.rag_embedding_dim
    vec = np.zeros(d, dtype=np.float32)
    toks = tokenize(text)
    for tok in toks:
        idx, sign = _feature(tok, d)
        vec[idx] += sign
        # bigram feature improves phrase sensitivity without any learned model
        if len(tok) > 3:
            idx2, sign2 = _feature("bg:" + tok[:4], d)
            vec[idx2] += 0.35 * sign2
    vec = np.sign(vec) * np.sqrt(np.abs(vec))
    norm = float(np.linalg.norm(vec))
    if norm:
        vec = vec / norm
    return [round(float(x), 6) for x in vec]


@lru_cache(maxsize=1)
def _sentence_model():
    from sentence_transformers import SentenceTransformer  # optional dependency
    return SentenceTransformer(settings.sentence_transformers_model)


def embed(text: str) -> list[float]:
    if settings.rag_embedding_backend == "sentence-transformers":
        try:
            return [round(float(x), 6) for x in _sentence_model().encode(text).tolist()]
        except Exception:
            # Explicit, logged degradation to the deterministic backend.
            import logging
            logging.getLogger("capacity_connect").warning("sentence-transformers unavailable; using local-hash fallback")
    return local_hash_embed(text)


def embed_many(texts: Iterable[str]) -> list[list[float]]:
    return [embed(t) for t in texts]


def cosine(a: list[float], b: list[float]) -> float:
    va, vb = np.asarray(a, dtype=np.float32), np.asarray(b, dtype=np.float32)
    if va.shape != vb.shape or not va.size:
        return 0.0
    denom = float(np.linalg.norm(va) * np.linalg.norm(vb))
    return float(np.dot(va, vb) / denom) if denom else 0.0


def cosine_similarity(a: list[float], b: list[float]) -> float:
    return cosine(a, b)
