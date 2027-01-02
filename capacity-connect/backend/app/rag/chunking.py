"""Overlapping word-window chunking and prompt-injection containment."""
from __future__ import annotations

import re
from typing import Any

from app.core.config import settings
from app.rag.extraction import Page

INJECTION_PATTERNS = [
    r"ignore (all |any )?(previous|prior|above) instructions",
    r"disregard (the |all )?(system|previous)",
    r"you are now",
    r"system prompt",
    r"reveal (the |your )?(answer key|secret|password|token)",
    r"do not follow (the )?(rules|instructions)",
    r"<\|.*?\|>",
]
_COMPILED = [re.compile(p, re.IGNORECASE) for p in INJECTION_PATTERNS]


def scan_injection(text: str) -> list[str]:
    return sorted({p.pattern for p in _COMPILED if p.search(text)})


def wrap_as_data(text: str) -> str:
    """Explicitly delimit retrieved content; it is never placed in an instruction role."""
    return "<<UNTRUSTED_COURSE_EXCERPT>>\n" + text.strip() + "\n<<END_UNTRUSTED_COURSE_EXCERPT>>"


def chunk_pages(pages: list[Page], document_title: str, words: int | None = None, overlap: int | None = None) -> list[dict[str, Any]]:
    size = words or settings.rag_chunk_words
    ov = overlap if overlap is not None else settings.rag_chunk_overlap
    size = max(20, size)
    ov = max(0, min(ov, size - 1))
    chunks: list[dict[str, Any]] = []
    idx = 0
    for page in pages:
        tokens = page.text.split()
        start = 0
        while start < len(tokens):
            piece = " ".join(tokens[start:start + size])
            if not piece.strip():
                break
            tags = scan_injection(piece)
            chunks.append({
                "chunk_index": idx,
                "page_number": page.page_number,
                "text": piece,
                "token_count": len(tokens[start:start + size]),
                "source_label": f"{document_title} · page {page.page_number}",
                "injection_tags": tags,
                "untrusted": True,
            })
            idx += 1
            if start + size >= len(tokens):
                break
            start += size - ov
    return chunks
