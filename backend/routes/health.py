"""Health and local runtime readiness endpoint."""

from fastapi import APIRouter

from backend.config import EMBEDDING_MODEL, OLLAMA_MODEL
from backend.rag_service import rag_service
from backend.schemas import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    ollama_connected, model_available = rag_service.check_ollama()
    doc_info = rag_service.get_document_info()
    status = "ok" if (ollama_connected and model_available) else "degraded"
    return HealthResponse(
        status=status,
        document_loaded=doc_info.loaded,
        ollama_connected=ollama_connected,
        ollama_model=OLLAMA_MODEL,
        model_available=model_available,
        embedding_model=EMBEDDING_MODEL,
        embedding_ready=rag_service.embedding_ready,
    )
