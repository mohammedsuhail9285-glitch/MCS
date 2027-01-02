"""Safe upload validation and page-preserving text extraction."""
from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader

from app.core.config import settings
from app.core.errors import ValidationError

ALLOWED = {".pdf": "application/pdf", ".txt": "text/plain", ".md": "text/markdown"}


@dataclass
class Page:
    page_number: int
    text: str


def validate_upload(filename: str, declared_type: str, data: bytes) -> str:
    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED:
        raise ValidationError(f"Unsupported file type '{suffix}'. Allowed: PDF, TXT, MD.")
    if not data:
        raise ValidationError("Uploaded file is empty")
    if len(data) > settings.max_upload_bytes:
        raise ValidationError(f"File exceeds {settings.max_upload_bytes} byte limit")
    if suffix == ".pdf" and not data.startswith(b"%PDF-"):
        raise ValidationError("File does not look like a valid PDF (magic bytes missing)")
    if declared_type and declared_type not in (ALLOWED[suffix], "application/octet-stream", "binary/octet-stream"):
        # Browsers are inconsistent; we enforce content, not just the declared MIME.
        if suffix == ".pdf" and not data.startswith(b"%PDF-"):
            raise ValidationError("Declared MIME does not match content")
    return suffix


def _clean(text: str) -> str:
    text = "".join(ch for ch in text if ch == "\n" or ch == "\t" or ord(ch) >= 32)
    return re.sub(r"[ \t]{2,}", " ", text).strip()


def extract_pages(path: Path, suffix: str) -> list[Page]:
    if suffix == ".pdf":
        reader = PdfReader(str(path))
        pages = []
        for i, page in enumerate(reader.pages, start=1):
            try:
                text = page.extract_text() or ""
            except Exception:
                text = ""
            if _clean(text):
                pages.append(Page(page_number=i, text=_clean(text)))
        return pages
    raw = path.read_bytes()
    try:
        text = raw.decode("utf-8")
    except UnicodeDecodeError:
        text = raw.decode("latin-1", errors="replace")
    # Markdown/text notes use a form-feed as an explicit page break.
    parts = text.split("\f") if "\f" in text else [text]
    return [Page(page_number=i + 1, text=t) for i, t in enumerate(parts) if _clean(t)]
