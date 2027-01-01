"""Document upload, metadata, chunk inspection, and starter suggestion routes."""

from fastapi import APIRouter, File, HTTPException, UploadFile

from backend.rag_service import ServiceError, rag_service
from backend.schemas import (
    ChunksResponse,
    DocumentInfo,
    SuggestionsResponse,
    UploadResponse,
)

router = APIRouter(tags=["documents"])


@router.get("/document", response_model=DocumentInfo)
def get_current_document() -> DocumentInfo:
    return rag_service.get_document_info()


@router.get("/chunks", response_model=ChunksResponse)
def list_chunks() -> ChunksResponse:
    try:
        return rag_service.get_chunks()
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/suggestions", response_model=SuggestionsResponse)
def get_suggestions() -> SuggestionsResponse:
    return SuggestionsResponse(suggestions=rag_service.get_suggestions())


@router.post("/upload", response_model=UploadResponse)
def upload_document(file: UploadFile = File(...)) -> UploadResponse:
    try:
        content = file.file.read()
        doc_info = rag_service.process_upload(
            original_filename=file.filename or "document.pdf",
            content=content,
        )
    except ServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500, detail=f"Failed to process document: {exc}"
        ) from exc
    finally:
        file.file.close()

    return UploadResponse(
        message=(
            f"Indexed {doc_info.page_count} "
            f"{'slides' if doc_info.source_type == 'pptx' else 'pages'} "
            f"into {doc_info.chunk_count} searchable chunks."
        ),
        document=doc_info,
    )


@router.delete("/document", response_model=DocumentInfo)
def delete_document() -> DocumentInfo:
    rag_service.clear_document()
    return rag_service.get_document_info()
