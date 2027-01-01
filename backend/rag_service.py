"""Thread-safe service layer wrapping the existing src/ RAG pipeline."""

from __future__ import annotations

import hashlib
import json
import re
import threading
import time
from collections.abc import Generator
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import ollama

from backend.config import (
    ALLOWED_EXTENSIONS,
    CHUNKS_PATH,
    DATA_DIR,
    EMBEDDINGS_PATH,
    EMBEDDING_MODEL,
    MAX_UPLOAD_BYTES,
    MAX_UPLOAD_MB,
    METADATA_PATH,
    OLLAMA_MODEL,
    OVERVIEW_PATH,
    VECTOR_STORE_DIR,
)
from backend.schemas import (
    AskResponse,
    ChunkItem,
    ChunksResponse,
    DocumentInfo,
    OverviewResponse,
    SourceChunk,
)
from src.chunking import chunk_pages
from src.generation import generate_answer, generate_document_overview
from src.ingestion import extract_pages
from src.ppt_ingestion import extract_slides


class ServiceError(Exception):
    """Domain error translated to structured HTTP responses."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class StudyRAGService:
    """Coordinates document indexing, cached vector retrieval, and Ollama generation."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._model_lock = threading.Lock()
        self._embeddings: np.ndarray | None = None
        self._chunks: list[dict[str, Any]] | None = None
        self._metadata: dict[str, Any] | None = None
        self._embedding_module: Any = None
        self._embedding_ready = False
        self._load_store_from_disk()

    @property
    def embedding_ready(self) -> bool:
        return self._embedding_ready

    def warm_embedding_model(self) -> None:
        """Lazily import src.embeddings without blocking store/health reads."""
        if self._embedding_module is not None:
            return
        with self._model_lock:
            if self._embedding_module is None:
                from src import embeddings as emb_mod

                self._embedding_module = emb_mod
                self._embedding_ready = True

    def _get_embedding_module(self) -> Any:
        if self._embedding_module is None:
            self.warm_embedding_model()
        return self._embedding_module

    def _load_store_from_disk(self) -> None:
        with self._lock:
            if EMBEDDINGS_PATH.exists() and CHUNKS_PATH.exists():
                try:
                    self._embeddings = np.load(EMBEDDINGS_PATH)
                    with CHUNKS_PATH.open("r", encoding="utf-8") as fh:
                        self._chunks = json.load(fh)
                except Exception:
                    self._embeddings = None
                    self._chunks = None
            else:
                self._embeddings = None
                self._chunks = None

            if METADATA_PATH.exists():
                try:
                    with METADATA_PATH.open("r", encoding="utf-8") as fh:
                        self._metadata = json.load(fh)
                except Exception:
                    self._metadata = None
            else:
                self._metadata = None

    def _ensure_store_loaded(self) -> tuple[np.ndarray, list[dict[str, Any]]]:
        with self._lock:
            if self._embeddings is None or self._chunks is None:
                self._load_store_from_disk()
            if self._embeddings is None or not self._chunks:
                raise ServiceError(
                    "No study document is indexed yet. Upload a PDF or PPTX first.",
                    status_code=404,
                )
            if len(self._embeddings) != len(self._chunks):
                raise ServiceError(
                    "Vector store is out of sync. Please re-upload your study material.",
                    status_code=500,
                )
            return self._embeddings, self._chunks

    @staticmethod
    def _safe_cosine_similarity(
        query_embedding: np.ndarray, embeddings: np.ndarray
    ) -> np.ndarray:
        """Cosine similarity with zero-norm protection to prevent NaN scores."""
        q = np.asarray(query_embedding, dtype=np.float32)
        mat = np.asarray(embeddings, dtype=np.float32)
        if mat.ndim == 1:
            mat = mat.reshape(1, -1)

        q_norm = float(np.linalg.norm(q))
        if q_norm == 0.0:
            return np.zeros(len(mat), dtype=np.float32)

        row_norms = np.linalg.norm(mat, axis=1)
        denom = row_norms * q_norm
        scores = np.zeros(len(mat), dtype=np.float32)
        valid = denom > 0.0
        scores[valid] = np.dot(mat[valid], q) / denom[valid]
        return scores

    @staticmethod
    def _extract_preview_title(chunks: list[dict[str, Any]] | None) -> str | None:
        if not chunks:
            return None
        first_text = str(chunks[0].get("text", "")).replace("\x0b", " ").strip()
        if not first_text:
            return None
        lines = [line.strip() for line in first_text.splitlines() if line.strip()]
        return " · ".join(lines[:2])[:100] if lines else None

    @staticmethod
    def _sanitize_filename(filename: str) -> str:
        name = Path(filename or "document.pdf").name
        name = re.sub(r"[^\w.\- ()]", "_", name).strip()
        return name or "document"

    def _has_cached_overview(self, document_id: str | None) -> bool:
        if not OVERVIEW_PATH.exists():
            return False
        try:
            with OVERVIEW_PATH.open("r", encoding="utf-8") as fh:
                payload = json.load(fh)
            return bool(payload.get("overview")) and (
                payload.get("document_id") == document_id
            )
        except Exception:
            return False

    def _infer_legacy_document_info(self) -> DocumentInfo:
        """Build accurate DocumentInfo for an already-existing vector_store without metadata.json."""
        assert self._chunks is not None
        page_numbers = {
            int(c.get("page_number", 0)) for c in self._chunks if c.get("page_number")
        }
        source_type = self._chunks[0].get("source_type")
        if not source_type:
            if (DATA_DIR / "uploaded.pptx").exists() and not (
                DATA_DIR / "uploaded.pdf"
            ).exists():
                source_type = "pptx"
            else:
                source_type = "pdf"

        candidate_file = DATA_DIR / f"uploaded.{source_type}"
        file_size = candidate_file.stat().st_size if candidate_file.exists() else None
        mtime = (
            datetime.fromtimestamp(
                CHUNKS_PATH.stat().st_mtime, tz=timezone.utc
            ).isoformat()
            if CHUNKS_PATH.exists()
            else None
        )
        preview_title = self._extract_preview_title(self._chunks)
        doc_id = hashlib.sha256(
            json.dumps(self._chunks[:3], sort_keys=True).encode("utf-8")
        ).hexdigest()[:12]

        return DocumentInfo(
            loaded=True,
            document_id=doc_id,
            filename=candidate_file.name if candidate_file.exists() else "indexed_notes",
            source_type=source_type,
            page_count=len(page_numbers),
            chunk_count=len(self._chunks),
            file_size_bytes=file_size,
            processed_at=mtime,
            has_overview=self._has_cached_overview(doc_id),
            preview_title=preview_title,
        )

    def get_document_info(self) -> DocumentInfo:
        with self._lock:
            if self._embeddings is None or not self._chunks:
                return DocumentInfo(loaded=False)
            if self._metadata:
                doc_id = self._metadata.get("document_id")
                return DocumentInfo(
                    loaded=True,
                    document_id=doc_id,
                    filename=self._metadata.get("filename"),
                    source_type=self._metadata.get("source_type"),
                    page_count=int(self._metadata.get("page_count", 0)),
                    chunk_count=len(self._chunks),
                    file_size_bytes=self._metadata.get("file_size_bytes"),
                    processed_at=self._metadata.get("processed_at"),
                    has_overview=self._has_cached_overview(doc_id),
                    preview_title=self._metadata.get("preview_title")
                    or self._extract_preview_title(self._chunks),
                )
            return self._infer_legacy_document_info()

    def process_upload(self, original_filename: str, content: bytes) -> DocumentInfo:
        safe_name = self._sanitize_filename(original_filename)
        ext = Path(safe_name).suffix.lower()

        if ext not in ALLOWED_EXTENSIONS:
            raise ServiceError(
                f"Unsupported file format '{ext or 'unknown'}'. Please upload a PDF or PPTX file.",
                status_code=400,
            )

        if not content:
            raise ServiceError("The uploaded file is empty.", status_code=400)

        if len(content) > MAX_UPLOAD_BYTES:
            raise ServiceError(
                f"File exceeds the {MAX_UPLOAD_MB} MB upload limit.",
                status_code=413,
            )

        DATA_DIR.mkdir(parents=True, exist_ok=True)
        VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)

        source_type = ext.lstrip(".")
        saved_path = DATA_DIR / f"uploaded{ext}"
        saved_path.write_bytes(content)

        # Reuse existing src/ extractors
        try:
            if source_type == "pdf":
                pages = extract_pages(str(saved_path))
            else:
                pages = extract_slides(str(saved_path))
        except Exception as exc:
            raise ServiceError(
                f"Could not read the {source_type.upper()} file: {exc}",
                status_code=400,
            ) from exc

        if not pages:
            raise ServiceError(
                "No readable text was found in this document. Try a text-based PDF or PPTX.",
                status_code=400,
            )

        # Reuse existing src/ chunker while preserving source_type metadata
        chunks = chunk_pages(pages)
        for chunk in chunks:
            chunk["source_type"] = source_type

        if not chunks:
            raise ServiceError(
                "Could not create text chunks from this document.",
                status_code=400,
            )

        emb_mod = self._get_embedding_module()
        embeddings = np.asarray(emb_mod.generate_embeddings(chunks), dtype=np.float32)

        doc_id = hashlib.sha256(content).hexdigest()[:12]
        processed_at = datetime.now(timezone.utc).isoformat()
        metadata = {
            "document_id": doc_id,
            "filename": safe_name,
            "source_type": source_type,
            "page_count": len(pages),
            "chunk_count": len(chunks),
            "file_size_bytes": len(content),
            "processed_at": processed_at,
            "preview_title": self._extract_preview_title(chunks),
        }

        with self._lock:
            np.save(EMBEDDINGS_PATH, embeddings)
            with CHUNKS_PATH.open("w", encoding="utf-8") as fh:
                json.dump(chunks, fh, indent=4, ensure_ascii=False)
            with METADATA_PATH.open("w", encoding="utf-8") as fh:
                json.dump(metadata, fh, indent=2, ensure_ascii=False)
            if OVERVIEW_PATH.exists():
                try:
                    OVERVIEW_PATH.unlink()
                except OSError:
                    pass

            self._embeddings = embeddings
            self._chunks = chunks
            self._metadata = metadata

        return self.get_document_info()

    def clear_document(self) -> None:
        with self._lock:
            for path in (EMBEDDINGS_PATH, CHUNKS_PATH, METADATA_PATH, OVERVIEW_PATH):
                if path.exists():
                    try:
                        path.unlink()
                    except OSError:
                        pass
            self._embeddings = None
            self._chunks = None
            self._metadata = None

    def get_chunks(self) -> ChunksResponse:
        _, chunks = self._ensure_store_loaded()
        doc = self.get_document_info()
        items = [
            ChunkItem(
                index=idx + 1,
                page_number=int(c.get("page_number", 0)),
                text=str(c.get("text", "")),
                source_type=c.get("source_type") or doc.source_type,
            )
            for idx, c in enumerate(chunks)
        ]
        return ChunksResponse(
            filename=doc.filename,
            source_type=doc.source_type,
            total_chunks=len(items),
            chunks=items,
        )

    def get_suggestions(self) -> list[str]:
        """Generate crisp starter study questions grounded in the loaded document."""
        with self._lock:
            chunks = self._chunks
        if not chunks:
            return []

        headings: list[str] = []
        seen: set[str] = set()
        for chunk in chunks:
            text = str(chunk.get("text", "")).replace("\x0b", "\n")
            lines = [line.strip() for line in text.splitlines() if line.strip()]
            if not lines:
                continue
            first = lines[0]
            if 6 <= len(first) <= 65 and not first.endswith("."):
                clean = re.sub(r"^\d+[\.)]\s*", "", first).strip()
                clean = clean.rstrip(":").rstrip("?")
                key = clean.lower()
                if key not in seen and len(clean) >= 5:
                    seen.add(key)
                    headings.append(clean)
            if len(headings) >= 5:
                break

        suggestions: list[str] = []
        for heading in headings[:3]:
            if heading.lower().startswith(("what ", "how ", "why ", "explain ")):
                suggestions.append(f"{heading}?")
            else:
                suggestions.append(f"Explain {heading} based on my notes")

        suggestions.append("Summarize the key definitions and concepts I should revise")
        return suggestions[:4]

    def retrieve_sources(self, query: str, top_k: int = 3) -> list[SourceChunk]:
        cleaned = query.strip()
        if not cleaned:
            raise ServiceError("Please enter a question.", status_code=400)

        embeddings, chunks = self._ensure_store_loaded()
        doc = self.get_document_info()
        emb_mod = self._get_embedding_module()

        query_embedding = emb_mod.generate_embedding(cleaned)
        similarities = self._safe_cosine_similarity(query_embedding, embeddings)
        k = min(max(1, top_k), len(chunks))
        top_indices = np.argsort(similarities)[::-1][:k]

        return [
            SourceChunk(
                page_number=int(chunks[idx]["page_number"]),
                text=str(chunks[idx]["text"]),
                similarity=float(similarities[idx]),
                source_type=chunks[idx].get("source_type") or doc.source_type,
            )
            for idx in top_indices
        ]

    @staticmethod
    def _build_qa_messages(
        query: str, sources: list[SourceChunk]
    ) -> list[dict[str, str]]:
        context = ""
        for src in sources:
            label = "Slide" if src.source_type == "pptx" else "Page"
            context += f"\nSource: {label} {src.page_number}\n{src.text}\n"

        return [
            {
                "role": "system",
                "content": (
                    "You are a helpful personal study assistant.\n\n"
                    "Answer using ONLY the provided study material.\n"
                    "If information is missing, say so clearly.\n"
                    "Structure your answer with clean headings or bullet points when helpful, "
                    "explain concepts clearly, and cite source pages/slides."
                ),
            },
            {
                "role": "user",
                "content": f"Study material:\n{context}\n\nQuestion:\n{query}",
            },
        ]

    def _translate_ollama_error(self, exc: Exception) -> ServiceError:
        msg = str(exc)
        low = msg.lower()
        if "connection" in low or "refused" in low or "failed to connect" in low:
            return ServiceError(
                "Could not connect to Ollama. Make sure Ollama is running locally (ollama serve).",
                status_code=503,
            )
        if "not found" in low and OLLAMA_MODEL.split(":")[0].lower() in low:
            return ServiceError(
                f"Ollama model '{OLLAMA_MODEL}' is not pulled yet. Run: ollama pull {OLLAMA_MODEL}",
                status_code=503,
            )
        return ServiceError(f"LLM generation failed: {msg}", status_code=502)

    def answer_question(self, question: str, top_k: int = 3) -> AskResponse:
        start = time.perf_counter()
        sources = self.retrieve_sources(question, top_k=top_k)
        # Reuse existing src.generation.generate_answer directly
        retrieved_dicts = [s.model_dump() for s in sources]
        try:
            answer = generate_answer(question.strip(), retrieved_dicts)
        except Exception as exc:
            raise self._translate_ollama_error(exc) from exc

        latency_ms = int((time.perf_counter() - start) * 1000)
        return AskResponse(
            question=question.strip(),
            answer=answer,
            sources=sources,
            model=OLLAMA_MODEL,
            latency_ms=latency_ms,
        )

    @staticmethod
    def _sse_event(event: str, data: dict[str, Any]) -> str:
        return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"

    def stream_answer(
        self, question: str, top_k: int = 3
    ) -> Generator[str, None, None]:
        start = time.perf_counter()
        try:
            sources = self.retrieve_sources(question, top_k=top_k)
        except ServiceError as exc:
            yield self._sse_event(
                "error", {"message": exc.message, "status_code": exc.status_code}
            )
            return
        except Exception as exc:
            yield self._sse_event("error", {"message": str(exc), "status_code": 500})
            return

        yield self._sse_event(
            "sources",
            {
                "sources": [s.model_dump() for s in sources],
                "model": OLLAMA_MODEL,
            },
        )

        messages = self._build_qa_messages(question.strip(), sources)
        try:
            stream = ollama.chat(model=OLLAMA_MODEL, messages=messages, stream=True)
            for chunk in stream:
                token = ""
                if isinstance(chunk, dict):
                    token = chunk.get("message", {}).get("content", "")
                else:
                    msg = getattr(chunk, "message", None)
                    token = getattr(msg, "content", "") if msg is not None else ""
                if token:
                    yield self._sse_event("token", {"token": token})
        except Exception as exc:
            translated = self._translate_ollama_error(exc)
            yield self._sse_event(
                "error",
                {
                    "message": translated.message,
                    "status_code": translated.status_code,
                },
            )
            return

        latency_ms = int((time.perf_counter() - start) * 1000)
        yield self._sse_event(
            "done", {"latency_ms": latency_ms, "model": OLLAMA_MODEL}
        )

    def get_overview(self, refresh: bool = False) -> OverviewResponse:
        _, chunks = self._ensure_store_loaded()
        doc = self.get_document_info()

        if not refresh and OVERVIEW_PATH.exists():
            try:
                with OVERVIEW_PATH.open("r", encoding="utf-8") as fh:
                    saved = json.load(fh)
                if saved.get("document_id") == doc.document_id and saved.get("overview"):
                    return OverviewResponse(
                        overview=saved["overview"],
                        document_id=doc.document_id,
                        filename=doc.filename,
                        cached=True,
                        model=saved.get("model", OLLAMA_MODEL),
                        latency_ms=0,
                    )
            except Exception:
                pass

        start = time.perf_counter()
        try:
            # Reuse existing src.generation.generate_document_overview directly
            overview_text = generate_document_overview(chunks)
        except Exception as exc:
            raise self._translate_ollama_error(exc) from exc

        latency_ms = int((time.perf_counter() - start) * 1000)
        VECTOR_STORE_DIR.mkdir(parents=True, exist_ok=True)
        with OVERVIEW_PATH.open("w", encoding="utf-8") as fh:
            json.dump(
                {
                    "document_id": doc.document_id,
                    "filename": doc.filename,
                    "overview": overview_text,
                    "model": OLLAMA_MODEL,
                    "generated_at": datetime.now(timezone.utc).isoformat(),
                },
                fh,
                indent=2,
                ensure_ascii=False,
            )

        return OverviewResponse(
            overview=overview_text,
            document_id=doc.document_id,
            filename=doc.filename,
            cached=False,
            model=OLLAMA_MODEL,
            latency_ms=latency_ms,
        )

    def check_ollama(self) -> tuple[bool, bool]:
        """Check whether Ollama daemon is reachable and configured model is available."""
        try:
            response = ollama.list()
        except Exception:
            return False, False

        models = (
            response.get("models", [])
            if isinstance(response, dict)
            else getattr(response, "models", [])
        )
        target = OLLAMA_MODEL.lower()
        target_base = target.split(":")[0]
        available = False
        for item in models:
            name = (
                item.get("model") or item.get("name")
                if isinstance(item, dict)
                else getattr(item, "model", None) or getattr(item, "name", None)
            )
            if not name:
                continue
            low = str(name).lower()
            if low == target or low == f"{target}:latest" or low.split(":")[0] == target_base:
                available = True
                break
        return True, available


rag_service = StudyRAGService()
