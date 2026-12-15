"""Pure cosine ranking over already course-scoped chunk vectors."""
from __future__ import annotations

from typing import Any

from app.core.config import settings
from app.rag.embeddings import cosine, embed


def rank_chunks(
    query: str,
    chunks: list[dict[str, Any]],
    top_k: int | None = None,
    min_score: float | None = None,
) -> list[dict[str, Any]]:
    qv = embed(query)
    k = top_k or settings.rag_top_k
    threshold = settings.rag_min_similarity if min_score is None else min_score
    scored = []
    for c in chunks:
        vec = c.get("vector") or []
        score = cosine(qv, vec) if vec else 0.0
        scored.append({**c, "score": round(score, 4)})
    scored.sort(key=lambda c: (-c["score"], c.get("page_number", 0), c.get("chunk_index", 0)))
    return [c for c in scored[:k] if c["score"] >= threshold]


def build_citations(chunks: list[dict[str, Any]], excerpt_words: int = 60) -> list[dict[str, Any]]:
    cites = []
    for c in chunks:
        words = c.get("text", "").split()
        excerpt = " ".join(words[:excerpt_words]) + ("…" if len(words) > excerpt_words else "")
        cites.append({
            "document_id": c.get("document_id"),
            "document_title": c.get("document_title", ""),
            "page": c.get("page_number", 1),
            "source_label": c.get("source_label", ""),
            "excerpt": excerpt,
            "score": c.get("score", 0.0),
            "chunk_id": c.get("id"),
        })
    return cites
