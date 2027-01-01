"""FastAPI entrypoint for the Personal Study Assistant backend."""

from __future__ import annotations

import threading
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.config import CORS_ORIGINS
from backend.rag_service import rag_service
from backend.routes import documents, health, study


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    # Pre-warm SentenceTransformer in the background so the API responds immediately
    loader = threading.Thread(
        target=rag_service.warm_embedding_model,
        name="embedding-warmup",
        daemon=True,
    )
    loader.start()
    yield


app = FastAPI(
    title="Personal Study Assistant API",
    version="1.0.0",
    description="FastAPI backend powering the React Study Assistant over local RAG + Ollama.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(study.router, prefix="/api")


@app.get("/")
def root() -> dict[str, str]:
    return {
        "name": "Personal Study Assistant API",
        "docs": "/docs",
        "health": "/api/health",
    }
