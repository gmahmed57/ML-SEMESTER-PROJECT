"""FastAPI integration tests (Phase 6)."""

from __future__ import annotations

from pathlib import Path

from fastapi.testclient import TestClient

from backend.app.main import app
from backend.app.services.detector import DetectorService


def test_api_health_models_analyze_and_history(tmp_path: Path) -> None:
    app.state.detector = DetectorService(history_db=tmp_path / "hist.sqlite3")
    client = TestClient(app)

    models_present = (
        Path("agents/agent1_stylometric/model.joblib").exists()
        and Path("agents/agent2_ngram/model.joblib").exists()
    )

    h = client.get("/api/health")
    assert h.status_code == 200
    assert h.json()["ready"] is models_present

    m = client.get("/api/models/status")
    assert m.status_code == 200
    assert m.json()["agent1"]["loaded"] is models_present
    assert m.json()["agent2"]["loaded"] is models_present

    # Short text -> uncertain / too_short, null percentages
    short = client.post("/api/analyze", json={"text": "Too short."})
    assert short.status_code == 200
    assert short.json()["verdict"] == "uncertain"
    assert short.json()["uncertain_reason"] == "too_short"
    assert short.json()["percent_ai"] is None

    # Full English prose -> scored when models present, or graceful agent_unavailable in CI
    prose = (
        "In contemporary society, artificial intelligence plays an increasingly pivotal role "
        "in transforming communication, education, and economic productivity. Furthermore, it is "
        "important to note that these technological advancements offer both remarkable "
        "opportunities and complex ethical challenges for modern global communities "
        "everywhere."
    )
    res = client.post(
        "/api/analyze",
        json={"text": prose, "include_sentences": True, "save_to_history": True},
    )
    assert res.status_code == 200
    body = res.json()
    assert "not proof of authorship" in body["disclaimer"]
    if models_present:
        assert len(body["sentences"]) == 2
    else:
        assert body["verdict"] == "uncertain"
        assert body["uncertain_reason"] == "agent_unavailable"

    hist = client.get("/api/history").json()
    assert len(hist) == 1
    assert client.delete("/api/history").json()["deleted"] == 1
    assert client.get("/api/history").json() == []


def test_extract_docx_endpoint() -> None:
    import io

    from docx import Document

    doc = Document()
    doc.add_paragraph("First paragraph from Word document.")
    buf = io.BytesIO()
    doc.save(buf)
    buf.seek(0)

    client = TestClient(app)
    resp = client.post(
        "/api/extract-text",
        files={
            "file": (
                "sample.docx",
                buf.read(),
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
    )
    assert resp.status_code == 200
    assert "First paragraph from Word document." in resp.json()["text"]
