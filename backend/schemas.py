"""Pydantic request and response schemas for the Study Assistant API."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    document_loaded: bool
    ollama_connected: bool
    ollama_model: str
    model_available: bool
    embedding_model: str
    embedding_ready: bool


class DocumentInfo(BaseModel):
    loaded: bool
    document_id: str | None = None
    filename: str | None = None
    source_type: str | None = None
    page_count: int = 0
    chunk_count: int = 0
    file_size_bytes: int | None = None
    processed_at: str | None = None
    has_overview: bool = False
    preview_title: str | None = None


class UploadResponse(BaseModel):
    message: str
    document: DocumentInfo


class AskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    top_k: int = Field(default=3, ge=1, le=10)


class SourceChunk(BaseModel):
    page_number: int
    text: str
    similarity: float
    source_type: str | None = None


class AskResponse(BaseModel):
    question: str
    answer: str
    sources: list[SourceChunk]
    model: str
    latency_ms: int


class OverviewRequest(BaseModel):
    refresh: bool = False


class OverviewResponse(BaseModel):
    overview: str
    document_id: str | None = None
    filename: str | None = None
    cached: bool = False
    model: str
    latency_ms: int


class ChunkItem(BaseModel):
    index: int
    page_number: int
    text: str
    source_type: str | None = None


class ChunksResponse(BaseModel):
    filename: str | None = None
    source_type: str | None = None
    total_chunks: int
    chunks: list[ChunkItem]


class SuggestionsResponse(BaseModel):
    suggestions: list[str]
