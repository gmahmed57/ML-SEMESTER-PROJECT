# Textora — Multi-Agent AI-Generated Text Detection Platform

Textora combines two independently trained classical-ML agents (**Stylometric & Structural** + **Lexical N-Gram TF-IDF**) coordinated through a deterministic **LangGraph** workflow, served via a **FastAPI** backend and a **React + TypeScript + Vite** frontend.

> **Note:** LangGraph is used as a typed, deterministic orchestration graph. No LLM is called anywhere in the system. Percentages represent calibrated classifier probabilities on the evaluation datasets — **not** proof of authorship and **not** the fraction of words written by AI.

---

## Requirements

- **Python** `>= 3.11` (specified in `pyproject.toml`)
- **uv** (Python package & environment manager)
- **Node.js & npm** (Node.js LTS recommended)
- **Windows** (works natively in PowerShell — no WSL required) or macOS/Linux

---

## First-Time Setup (Windows PowerShell)

### 1. Clone the repository
```powershell
git clone https://github.com/gmahmed57/ML-SEMESTER-PROJECT.git
cd ML-SEMESTER-PROJECT
```

### 2. Install backend dependencies
```powershell
uv sync --extra dev
```
*(If `uv` is installed as a Python module and not on your `PATH`, run `python -m uv sync --extra dev`.)*

### 3. Install frontend dependencies
```powershell
cd frontend
npm install
cd ..
```

### 4. Obtain or train the two required model artifacts
Trained `.joblib` binaries are excluded from Git via `.gitignore` (`agents/**/*.joblib`). Before running inference, both agent directories must contain their verified model and metadata files:

```text
agents/
├── agent1_stylometric/
│   ├── model.joblib
│   └── metadata.json
└── agent2_ngram/
    ├── model.joblib
    └── metadata.json
```

You can either copy pre-trained `model.joblib` and `metadata.json` files into those exact directories, **or** train them locally from scratch:

```powershell
uv run python scripts/download_data.py
uv run python scripts/build_splits.py
uv run python scripts/train_agent1.py
uv run python scripts/train_agent2.py
uv run python scripts/fit_coordinator.py
```

Both `agents/agent1_stylometric/agent.py` and `agents/agent2_ngram/agent.py` verify `metadata.json` (agent name, feature/preprocessing versions, schema hash, and `model_sha256`) at startup. If a model or metadata file is missing, the backend still starts cleanly with `ready: false` and reports the exact missing path in `/api/models/status`.

### 5. Start the complete application
```powershell
python dev.py
```

### 6. Verify model readiness
Once running, open:
- `http://localhost:8000/api/health` → confirm `"ready": true`
- `http://localhost:8000/api/models/status` → confirm both `agent1.loaded` and `agent2.loaded` are `true`

---

## Daily Development

Start both the FastAPI backend and React/Vite frontend together with one command from the project root:

```powershell
python dev.py
```

Press `Ctrl+C` in the terminal to stop both servers cleanly.

### Troubleshooting: Run Services Individually
- **Backend only:**
  ```powershell
  uv run uvicorn backend.app.main:app --reload --port 8000
  ```
  *(or `python -m uv run uvicorn backend.app.main:app --reload --port 8000`)*
- **Frontend only:**
  ```powershell
  cd frontend
  npm run dev
  ```

---

## Useful URLs

| Service | URL |
|---|---|
| Frontend (Textora UI) | http://localhost:5173 |
| Backend Health | http://localhost:8000/api/health |
| Model Readiness Status | http://localhost:8000/api/models/status |
| Interactive API Docs (Swagger) | http://localhost:8000/docs |

---

## Naming Note

The user-facing product name is **Textora**. Internal technical identifiers (`veritext` in `pyproject.toml`, `veritext-frontend` in `frontend/package.json`, `VeriText API` in `backend/app/main.py`, and `data/interim/veritext_history.sqlite3`) are intentionally preserved for backwards compatibility.

---

## Results
<!-- RESULTS:START -->
## Experimental Results (Generated from Locked Test Reports)

### Individual Agents (Locked Test Partitions)
| Agent | Dataset | N | PR-AUC | ROC-AUC | Brier | ECE | F1 | Human FPR |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Agent 1 (Stylometric SVM-RBF) | DAIGT V2 | 4,486 | 0.9826 | 0.9880 | 0.0378 | 0.0081 | 0.9355 | 0.0427 |
| Agent 2 (N-Gram LinearSVC) | HC3 | 6,500 | 0.9993 | 0.9995 | 0.0044 | 0.0017 | 0.9938 | 0.0051 |

### Cross-Dataset & LangGraph Coordinator Matrix
| Test Partition | N | Agent 1 ROC | Agent 2 ROC | Coordinator ROC | Coordinator Human FPR | Uncertain Rate |
|---|---:|---:|---:|---:|---:|---:|
| `dataset1_daigt_test` | 4,486 | 0.9880 | 0.8904 | **0.9836** | 0.0281 | 0.1855 |
| `dataset2_hc3_test` | 6,500 | 0.6520 | 0.9995 | **0.9960** | 0.0021 | 0.1611 |
| `combined_test` | 10,986 | 0.8347 | 0.9622 | **0.9869** | 0.0128 | 0.1710 |
<!-- RESULTS:END -->
