"""Q&A (JSON + SSE streaming) and document overview routes."""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from backend.rag_service import ServiceError, rag_service
from backend.schemas import (
    AskRequest,
    AskResponse,
    OverviewRequest,
    OverviewResponse,
)

router = APIRouter(tags=["study"])


@router.post("/ask", response_model=AskResponse)
def ask_question(payload: AskRequest) -> AskResponse:
    try:
        return rag_service.answer_question(payload.question, top_k=payload.top_k)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/ask/stream")
def ask_question_stream(payload: AskRequest) -> StreamingResponse:
    return StreamingResponse(
        rag_service.stream_answer(payload.question, top_k=payload.top_k),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/overview", response_model=OverviewResponse)
def generate_overview(payload: OverviewRequest | None = None) -> OverviewResponse:
    refresh = payload.refresh if payload else False
    try:
        return rag_service.get_overview(refresh=refresh)
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
