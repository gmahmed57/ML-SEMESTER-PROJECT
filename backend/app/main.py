"""FastAPI application entrypoint for VeriText."""

from __future__ import annotations

import io
import logging
from contextlib import asynccontextmanager
from typing import Annotated

from docx import Document
from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pypdf import PdfReader

from backend.app.schemas import AnalyzeResponse, AnalyzeTextRequest, HealthResponse, HistoryItem
from backend.app.services.detector import DetectorService
from text_core import __version__

logger = logging.getLogger("veritext.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if getattr(app.state, "detector", None) is None:
        app.state.detector = DetectorService()
    yield


app = FastAPI(
    title="VeriText API",
    version=__version__,
    description="Multi-Agent AI-Generated Text Detection Platform",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


def _get_detector(request: Request) -> DetectorService:
    det: DetectorService | None = getattr(request.app.state, "detector", None)
    if det is None:
        det = DetectorService()
        request.app.state.detector = det
    return det


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    det = _get_detector(request)
    return HealthResponse(status="ok", version=__version__, ready=det.ready)


@app.get("/api/models/status")
def models_status(request: Request) -> dict:
    return _get_detector(request).models_status()


@app.post("/api/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeTextRequest, request: Request) -> AnalyzeResponse:
    det = _get_detector(request)
    res = det.analyze(
        raw_text=payload.text,
        include_sentences=payload.include_sentences,
        save_to_history=payload.save_to_history,
    )
    # IR-11: Never log submitted text
    logger.info(
        "analyze request_id=%s verdict=%s n_words=%d latency_ms=%.1f",
        res.request_id,
        res.verdict,
        res.n_words,
        res.total_latency_ms,
    )
    return res


def _extract_uploaded_text(filename: str, raw_bytes: bytes) -> str:
    fname = filename.lower()
    if fname.endswith(".pdf"):
        reader = PdfReader(io.BytesIO(raw_bytes))
        return "\n".join(page.extract_text() or "" for page in reader.pages)
    if fname.endswith(".docx"):
        doc = Document(io.BytesIO(raw_bytes))
        return "\n".join(p.text for p in doc.paragraphs if p.text.strip())
    if fname.endswith(".doc"):
        # Best-effort plain-text fallback for legacy binary .doc files
        text = raw_bytes.decode("utf-8", errors="ignore")
        if sum(ch.isprintable() for ch in text[:500]) < 200:
            raise HTTPException(
                status_code=422,
                detail=(
                    "Legacy binary .doc format is not supported; "
                    "please save as .docx, .pdf, or .txt."
                ),
            )
        return text
    return raw_bytes.decode("utf-8", errors="replace")


@app.post("/api/extract-text")
async def extract_text_endpoint(file: Annotated[UploadFile, File(...)]) -> dict[str, str]:
    raw_bytes = await file.read()
    if len(raw_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB limit.")
    extracted = _extract_uploaded_text(file.filename or "", raw_bytes)[:150000].strip()
    if not extracted:
        raise HTTPException(status_code=422, detail="No readable text found in uploaded file.")
    return {"filename": file.filename or "document", "text": extracted}


@app.post("/api/analyze/file", response_model=AnalyzeResponse)
async def analyze_file(
    request: Request,
    file: Annotated[UploadFile, File(...)],
    include_sentences: Annotated[bool, Form()] = True,
    save_to_history: Annotated[bool, Form()] = False,
) -> AnalyzeResponse:
    raw_bytes = await file.read()
    if len(raw_bytes) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File exceeds 5 MB limit.")

    extracted = _extract_uploaded_text(file.filename or "", raw_bytes)[:150000].strip()
    if not extracted:
        raise HTTPException(status_code=422, detail="No readable text found in uploaded file.")

    det = _get_detector(request)
    return det.analyze(
        raw_text=extracted,
        include_sentences=include_sentences,
        save_to_history=save_to_history,
    )


@app.get("/api/history", response_model=list[HistoryItem])
def get_history(request: Request, limit: int = 50) -> list[HistoryItem]:
    return _get_detector(request).history.list_recent(limit=min(max(limit, 1), 200))


@app.delete("/api/history")
def clear_history(request: Request) -> dict[str, int]:
    deleted = _get_detector(request).history.clear()
    return {"deleted": deleted}
