# StudySpace — Personal Study Assistant

A **local-first Retrieval-Augmented Generation (RAG) study companion** that lets you upload lecture PDFs and PowerPoint decks, ask questions with exact page/slide citations, and generate structured exam-preparation overviews — running entirely on your machine with **no external LLM API keys required**.

![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.170-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=18181B)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![Ollama](https://img.shields.io/badge/Ollama-llama3.2%3A3b-18181B)

---

## Features

- **PDF & PowerPoint Ingestion** — Extracts text from `.pdf` files via PyMuPDF and text frames + tables from `.pptx` decks via `python-pptx`.
- **Local Semantic Search** — Splits content into overlapping chunks, generates 384-dim embeddings with `all-MiniLM-L6-v2` (Sentence Transformers), and ranks matches using NumPy cosine similarity with zero-norm protection.
- **Grounded Q&A with Live Streaming** — Answers strictly from your uploaded material using local **Ollama (`llama3.2:3b`)**, supporting both standard JSON responses and real-time Server-Sent Events (SSE) token streaming with stop/retry controls.
- **Verifiable Citations** — Every answer displays ranked source cards showing page/slide numbers, visual similarity scores, and expandable excerpts.
- **Exam Overview Generator** — Uses a batched map-reduce summarization pipeline (`generate_document_overview`) to produce a structured revision sheet covering main topics, subtopics, key definitions, and concepts to revise — cached per document with Copy and `.md` export.
- **Source Explorer** — Search and inspect every extracted chunk stored in the vector store.
- **Study-Focused UI** — Warm sunlit yellow light theme and charcoal-gold dark mode, starter question suggestions derived directly from your notes, adjustable `top_k` retrieval slider, streaming toggle, live Ollama health indicator, and per-document chat persistence in `localStorage`.
- **Woofy, the Study Companion** — An interactive animated SVG puppy who greets you on arrival (`"Hello! Ask us anything!"`), reacts while generating answers or indexing uploads, celebrates when citations arrive, and can be petted or tucked away anytime.
- **Legacy Prototypes Preserved** — Keeps the original Streamlit app (`app.py`) and CLI smoke test (`main.py`) working alongside the FastAPI + React stack.

---

## Architecture

```mermaid
flowchart LR
    subgraph Frontend["React + Vite + Tailwind (localhost:5173)"]
        UI["ChatView / OverviewView / SourceExplorer / Woofy"]
        API["API Client (REST + SSE)"]
    end

    subgraph Backend["FastAPI Backend (localhost:8000)"]
        ROUTES["routes: health, documents, study"]
        SVC["StudyRAGService (thread-safe cache)"]
    end

    subgraph RAG["Core RAG Pipeline (src/)"]
        EXT["PyMuPDF / python-pptx"]
        CHK["chunk_pages()"]
        EMB["all-MiniLM-L6-v2"]
        VS["NumPy Vector Store (data/vector_store/)"]
    end

    LLM["Ollama (llama3.2:3b)"]

    UI --> API
    API -- "/api/* (Vite proxy)" --> ROUTES
    ROUTES --> SVC
    SVC --> EXT --> CHK --> EMB --> VS
    VS --> SVC
    SVC --> LLM
```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3.4, `lucide-react`, `react-markdown`, `remark-gfm` |
| **Backend** | FastAPI, Uvicorn, Pydantic v2, `python-multipart`, `python-dotenv` |
| **Document Parsing** | PyMuPDF (`pymupdf`), `python-pptx` |
| **Embeddings & Vector Search** | Sentence Transformers (`all-MiniLM-L6-v2`), NumPy |
| **Local LLM** | Ollama (`llama3.2:3b`) |
| **Prototype UI** | Streamlit (`app.py`) |

---

## Project Structure

```text
StudySpace/
├── backend/
│   ├── __init__.py
│   ├── config.py            # Paths, env settings, CORS & upload limits
│   ├── main.py              # FastAPI app, CORS middleware & lifespan warmup
│   ├── rag_service.py       # Thread-safe wrapper reusing src/ pipeline
│   ├── schemas.py           # Pydantic request/response models
│   └── routes/
│       ├── __init__.py
│       ├── documents.py     # Upload, metadata, chunks, suggestions, delete
│       ├── health.py        # Backend, index & Ollama readiness probe
│       └── study.py         # Ask (JSON + SSE stream) & overview endpoints
├── src/
│   ├── ingestion.py         # PDF extraction (PyMuPDF)
│   ├── ppt_ingestion.py     # PPTX extraction (python-pptx)
│   ├── chunking.py          # Sliding-window text chunking
│   ├── embeddings.py        # SentenceTransformer embedding helpers
│   ├── storage.py           # NumPy & JSON persistence helpers
│   ├── retrieval.py         # Cosine similarity retrieval
│   └── generation.py        # Ollama Q&A + map-reduce document overview
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js       # Proxies /api -> http://127.0.0.1:8000
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── ChatView.jsx
│       │   ├── MarkdownContent.jsx
│       │   ├── OverviewView.jsx
│       │   ├── Sidebar.jsx
│       │   ├── SourceCard.jsx
│       │   ├── SourceExplorerView.jsx
│       │   ├── UploadZone.jsx
│       │   └── WoofyPet.jsx
│       ├── services/api.js  # REST & SSE streaming client
│       └── utils/format.js
├── app.py                   # Original Streamlit prototype
├── main.py                  # Standalone CLI test script
├── requirements.txt
└── .gitignore
```

---

## API Reference

Interactive Swagger docs are available at **`http://127.0.0.1:8000/docs`** while the backend is running.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | API info and links to docs/health |
| `GET` | `/api/health` | Checks backend, vector store, embedding model, and Ollama status |
| `GET` | `/api/document` | Returns metadata for the currently indexed document |
| `POST` | `/api/upload` | Uploads and indexes a `.pdf` or `.pptx` (`multipart/form-data`) |
| `DELETE` | `/api/document` | Clears the currently indexed document and cached overview |
| `GET` | `/api/chunks` | Lists all extracted chunks with page/slide numbers |
| `GET` | `/api/suggestions` | Returns starter study questions generated from the document |
| `POST` | `/api/ask` | Runs retrieval + Ollama generation and returns JSON (`{ question, top_k }`) |
| `POST` | `/api/ask/stream` | Streams `sources`, `token`, `done`, or `error` events over SSE |
| `POST` | `/api/overview` | Generates (or returns cached) exam-prep overview (`{ refresh }`) |

---
## 📸 Application Screenshots

### StudySpace Interface

![StudySpace Screenshot 1](screenshots/rag1.png)

### Document Upload Workspace

Upload your PDF and PowerPoint study materials to StudySpace and build your personal AI-powered study workspace.

![StudySpace Document Upload Workspace](screenshots/rag2.png)

### Document Overview

![StudySpace Screenshot 3](screenshots/rag3.png)

### Source Explorer

![StudySpace Screenshot 4](screenshots/rag4.png)

## Getting Started

### Prerequisites

- **Python 3.11+** (tested on Python 3.13)
- **Node.js LTS** (with `npm`)
- **[Ollama](https://ollama.com/)** installed locally

### 1. Pull the Local LLM

```powershell
ollama pull llama3.2:3b
```

Make sure Ollama is running locally (usually starts automatically after installation, or run `ollama serve`).

### 2. Set Up the Python Backend

```powershell
cd StudySpace
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Start FastAPI:

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8000
```

> The first startup downloads and warms the `all-MiniLM-L6-v2` embedding model in a background thread so `/api/health` and `/api/document` remain immediately responsive.

### 3. Set Up the React Frontend

In a second terminal:

```powershell
cd StudySpace\frontend
npm install
npm run dev
```

Open **`http://localhost:5173`**. Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### Optional: Production Frontend Build

```powershell
cd StudySpace\frontend
npm run build
```

### Optional: Original Streamlit Prototype

```powershell
streamlit run app.py
```

---

## Configuration (Environment Variables)

All settings are optional and read via `python-dotenv` from a `.env` file in the project root:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `OLLAMA_MODEL` | `llama3.2:3b` | Ollama model tag used for Q&A and overview generation |
| `EMBEDDING_MODEL` | `all-MiniLM-L6-v2` | Sentence Transformers model for embeddings |
| `DATA_DIR` | `./data` | Directory for uploaded files and `vector_store/` |
| `MAX_UPLOAD_MB` | `50` | Maximum allowed upload size in megabytes |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Comma-separated allowed CORS origins |

---

## Privacy Note

Before pushing to a public repository, make sure personal study files and local secrets are ignored in `.gitignore` (add `data/` alongside `.env`, `.venv/`, `frontend/node_modules/`, and `frontend/dist/`).

---

## Roadmap

- Multi-document library with switching and per-document deletion
- Sentence- and paragraph-aware chunking to avoid mid-word splits
- Persistent server-side chat history
- Flashcard and practice quiz generation from indexed notes
