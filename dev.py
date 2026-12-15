"""One-command cross-platform development launcher for Textora (backend + frontend)."""

from __future__ import annotations

import os
import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FRONTEND_DIR = ROOT / "frontend"

REQUIRED_FILES = [
    ROOT / "pyproject.toml",
    ROOT / "backend" / "app" / "main.py",
    FRONTEND_DIR / "package.json",
]

MODEL_FILES = [
    ROOT / "agents" / "agent1_stylometric" / "model.joblib",
    ROOT / "agents" / "agent1_stylometric" / "metadata.json",
    ROOT / "agents" / "agent2_ngram" / "model.joblib",
    ROOT / "agents" / "agent2_ngram" / "metadata.json",
]


def _resolve_uv_cmd() -> list[str] | None:
    uv_bin = shutil.which("uv")
    if uv_bin:
        return [uv_bin]
    probe = subprocess.run(
        [sys.executable, "-m", "uv", "--version"],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
        check=False,
    )
    if probe.returncode == 0:
        return [sys.executable, "-m", "uv"]
    return None


def _preflight() -> tuple[list[str], str]:
    if tuple(sys.version_info[:2]) < (3, 11):
        raise SystemExit(
            f"[Textora] Python 3.11+ is required (found {sys.version.split()[0]})."
        )

    missing_files = [str(p.relative_to(ROOT)) for p in REQUIRED_FILES if not p.exists()]
    if missing_files:
        raise SystemExit(
            "[Textora] Missing required project files:\n  - "
            + "\n  - ".join(missing_files)
        )

    uv_cmd = _resolve_uv_cmd()
    if uv_cmd is None:
        raise SystemExit(
            "[Textora] 'uv' was not found on PATH or as a Python module.\n"
            "Install it with:\n"
            "  pip install uv\n"
            "Then install backend dependencies:\n"
            "  uv sync"
        )

    if not (ROOT / ".venv").exists():
        raise SystemExit(
            "[Textora] Python virtual environment (.venv) not found.\n"
            "Run first-time backend setup:\n"
            "  uv sync"
        )

    node_bin = shutil.which("node")
    npm_bin = shutil.which("npm")
    if not node_bin or not npm_bin:
        raise SystemExit(
            "[Textora] Node.js and npm are required to run the frontend.\n"
            "Install Node.js LTS from https://nodejs.org/ and then run:\n"
            "  cd frontend && npm install"
        )

    if not (FRONTEND_DIR / "node_modules").exists():
        raise SystemExit(
            "[Textora] Frontend dependencies are not installed (frontend/node_modules missing).\n"
            "Run first-time frontend setup:\n"
            "  cd frontend && npm install"
        )

    missing_models = [str(p.relative_to(ROOT)) for p in MODEL_FILES if not p.exists()]
    if missing_models:
        print(
            "[Textora] Warning: Some trained model artifacts are missing:\n  - "
            + "\n  - ".join(missing_models)
            + "\n  The backend will start with ready=false until models are placed or trained "
            "(see README.md).\n",
            flush=True,
        )

    return uv_cmd, npm_bin


def _terminate_process(proc: subprocess.Popen[bytes] | subprocess.Popen[str], name: str) -> None:
    if proc.poll() is not None:
        return
    print(f"[Textora] Stopping {name} (PID {proc.pid})...", flush=True)
    try:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                check=False,
            )
        else:
            proc.terminate()
            proc.wait(timeout=5)
    except subprocess.TimeoutExpired:
        proc.kill()
    except Exception:
        try:
            proc.kill()
        except Exception:
            pass


def main() -> int:
    uv_cmd, npm_bin = _preflight()

    backend_cmd = [*uv_cmd, "run", "uvicorn", "backend.app.main:app", "--reload", "--port", "8000"]
    frontend_cmd = [npm_bin, "run", "dev"]

    popen_kwargs: dict[str, object] = {}
    if os.name == "nt" and hasattr(subprocess, "CREATE_NEW_PROCESS_GROUP"):
        popen_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP

    print("[Textora] Starting FastAPI backend...", flush=True)
    print(f"          Command: {' '.join(backend_cmd)}", flush=True)
    backend_proc = subprocess.Popen(backend_cmd, cwd=ROOT, **popen_kwargs)

    print("[Textora] Starting React/Vite frontend...", flush=True)
    print(f"          Command: {' '.join(frontend_cmd)} (in frontend/)", flush=True)
    frontend_proc = subprocess.Popen(frontend_cmd, cwd=FRONTEND_DIR, **popen_kwargs)

    print(
        "\n[Textora] Development servers running:\n"
        "  Frontend:      http://localhost:5173\n"
        "  Backend API:   http://localhost:8000/docs\n"
        "  Health Check:  http://localhost:8000/api/health\n"
        "  Model Status:  http://localhost:8000/api/models/status\n"
        "  Press Ctrl+C to stop both servers.\n",
        flush=True,
    )

    def _handle_sig(_signum: int, _frame: object) -> None:
        raise KeyboardInterrupt

    signal.signal(signal.SIGINT, _handle_sig)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _handle_sig)
    if hasattr(signal, "SIGBREAK"):
        signal.signal(signal.SIGBREAK, _handle_sig)

    try:
        while True:
            b_code = backend_proc.poll()
            if b_code is not None:
                print(
                    f"\n[Textora] Backend exited unexpectedly with code {b_code}.",
                    file=sys.stderr,
                    flush=True,
                )
                _terminate_process(frontend_proc, "frontend")
                return b_code if b_code != 0 else 1

            f_code = frontend_proc.poll()
            if f_code is not None:
                print(
                    f"\n[Textora] Frontend exited unexpectedly with code {f_code}.",
                    file=sys.stderr,
                    flush=True,
                )
                _terminate_process(backend_proc, "backend")
                return f_code if f_code != 0 else 1

            time.sleep(0.5)
    except KeyboardInterrupt:
        print("\n[Textora] Shutting down development servers...", flush=True)
        _terminate_process(frontend_proc, "frontend")
        _terminate_process(backend_proc, "backend")
        print("[Textora] Shutdown complete.", flush=True)
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
