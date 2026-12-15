"""Safe file storage: local in development, optional S3-compatible in production."""
from __future__ import annotations

import hashlib
import re
import uuid
from pathlib import Path

from app.core.config import settings
from app.core.errors import AppError


def safe_filename(name: str) -> str:
    base = Path(name).name
    base = re.sub(r"[^A-Za-z0-9._-]", "_", base)
    return (base or "upload.bin")[:200]


def put(data: bytes, original_name: str, subdir: str = "documents") -> tuple[str, str]:
    """Returns (relative storage key, sha256 checksum). Never uses user-controlled paths."""
    checksum = hashlib.sha256(data).hexdigest()
    key = f"{subdir}/{uuid.uuid4().hex}-{safe_filename(original_name)}"
    if settings.storage_backend == "s3":
        return _put_s3(data, key), checksum
    target = settings.storage_path / key
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return key, checksum


def _put_s3(data: bytes, key: str) -> str:
    if not (settings.s3_bucket and settings.s3_access_key and settings.s3_secret_key):
        raise AppError("S3 storage is configured but credentials/bucket are missing", 500, "storage_error")
    try:
        import boto3  # optional dependency, listed in requirements
        client = boto3.client(
            "s3", endpoint_url=settings.s3_endpoint or None,
            aws_access_key_id=settings.s3_access_key, aws_secret_access_key=settings.s3_secret_key,
            region_name=settings.s3_region,
        )
        client.put_object(Bucket=settings.s3_bucket, Key=key, Body=data)
        return f"s3://{settings.s3_bucket}/{key}"
    except ImportError as exc:
        raise AppError("boto3 is required for S3 storage", 500, "storage_error") from exc


def get(key: str) -> Path:
    if key.startswith("s3://"):
        raise AppError("Direct filesystem read is unavailable for S3 objects", 400, "storage_error")
    path = settings.storage_path / key
    # Containment check against traversal.
    root = settings.storage_path.resolve()
    if root not in path.resolve().parents and path.resolve() != root:
        raise AppError("Invalid storage path", 400, "storage_error")
    return path


def get_bytes(key: str) -> bytes:
    if key.startswith("s3://"):
        import boto3  # optional
        client = boto3.client("s3", endpoint_url=settings.s3_endpoint or None,
                              aws_access_key_id=settings.s3_access_key,
                              aws_secret_access_key=settings.s3_secret_key,
                              region_name=settings.s3_region)
        bucket, _, obj = key[5:].partition("/")
        return client.get_object(Bucket=bucket, Key=obj)["Body"].read()
    return get(key).read_bytes()
