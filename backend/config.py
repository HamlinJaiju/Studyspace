"""Configuration and filesystem paths for the FastAPI backend."""

from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv

PROJECT_ROOT = Path(__file__).resolve().parent.parent

# Load local .env if present (never fails if missing)
load_dotenv(PROJECT_ROOT / ".env")

DATA_DIR = Path(os.getenv("DATA_DIR", str(PROJECT_ROOT / "data"))).resolve()
VECTOR_STORE_DIR = DATA_DIR / "vector_store"
EMBEDDINGS_PATH = VECTOR_STORE_DIR / "embeddings.npy"
CHUNKS_PATH = VECTOR_STORE_DIR / "chunks.json"
METADATA_PATH = VECTOR_STORE_DIR / "metadata.json"
OVERVIEW_PATH = VECTOR_STORE_DIR / "overview.json"

OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.2:3b")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "50"))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024

ALLOWED_EXTENSIONS = {".pdf", ".pptx"}

_raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173",
)
CORS_ORIGINS = [origin.strip() for origin in _raw_origins.split(",") if origin.strip()]
