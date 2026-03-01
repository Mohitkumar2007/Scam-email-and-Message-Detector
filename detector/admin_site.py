import json
import threading
import time
from pathlib import Path
from typing import Any

from django.conf import settings
from django.contrib import admin
from django.http import HttpRequest, JsonResponse, HttpResponseForbidden
from django.template.response import TemplateResponse
from django.urls import path, reverse

from .models import Dataset

TRAIN_STATUS_PATH = Path("logs/training_status.json")
TRAIN_LOG_PATH = Path("logs/training_last.log")


def _read_last_json_line(path: Path) -> dict | None:
    if not path.exists():
        return None
    try:
        with path.open("r", encoding="utf-8") as f:
            lines = f.readlines()
        if not lines:
            return None
        return json.loads(lines[-1].strip())
    except Exception:
        return None


def _get_training_status() -> dict:
    if not TRAIN_STATUS_PATH.exists():
        return {"status": "IDLE"}
    try:
        with TRAIN_STATUS_PATH.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {"status": "IDLE"}


def _set_training_status(payload: dict) -> None:
    TRAIN_STATUS_PATH.parent.mkdir(parents=True, exist_ok=True)
    with TRAIN_STATUS_PATH.open("w", encoding="utf-8") as f:
        json.dump(payload, f)


def _tail_lines(path: Path, max_lines: int = 20) -> list[str]:
    if not path.exists():
        return []
    with path.open("r", encoding="utf-8", errors="ignore") as f:
        lines = f.readlines()
    return [line.rstrip("\n") for line in lines[-max_lines:]]


def _run_training() -> None:
    import subprocess
    import sys

    _set_training_status(
        {
            "status": "RUNNING",
            "started_at": time.time(),
            "message": "Training started.",
        }
    )
    TRAIN_LOG_PATH.parent.mkdir(parents=True, exist_ok=True)
    with TRAIN_LOG_PATH.open("w", encoding="utf-8") as log_file:
        process = subprocess.Popen(
            [
                sys.executable,
                "ml/train_model.py",
                "--bidirectional",
            ],
            stdout=log_file,
            stderr=subprocess.STDOUT,
        )
        exit_code = process.wait()
    if exit_code == 0:
        _set_training_status(
            {
                "status": "COMPLETED",
                "ended_at": time.time(),
                "message": "Training completed successfully.",
            }
        )
    else:
        _set_training_status(
            {
                "status": "FAILED",
                "ended_at": time.time(),
                "message": f"Training failed with code {exit_code}.",
            }
        )


class ScamAdminSite(admin.AdminSite):
    site_header = "Scam Detecting AI"
    site_title = "Scam Detecting AI Admin"
    index_title = "Security Operations Console"

    def each_context(self, request: HttpRequest) -> dict[str, Any]:
        context = super().each_context(request)
        datasets_count = Dataset.objects.count()

        last_metrics = _read_last_json_line(Path("logs/training_metrics.jsonl")) or {}
        model_config = None
        if settings.CONFIG_PATH.exists():
            try:
                model_config = json.loads(settings.CONFIG_PATH.read_text(encoding="utf-8"))
            except Exception:
                model_config = None

        artifacts = {
            "model": settings.MODEL_PATH,
            "vocab": settings.VOCAB_PATH,
            "config": settings.CONFIG_PATH,
        }
        artifacts_status = {k: v.exists() for k, v in artifacts.items()}

        reports = {
            "roc_curve": settings.BASE_DIR / "reports" / "roc_curve.png",
        }
        roc_path = reports["roc_curve"]
        reports["roc_curve_exists"] = roc_path.exists()

        context.update(
            {
                "dashboard": {
                    "datasets_count": datasets_count,
                    "last_training_at": last_metrics.get("timestamp"),
                    "model_type": (model_config or {}).get("model_type", "lstm").upper(),
                    "accuracy": last_metrics.get("accuracy"),
                    "f1": last_metrics.get("f1"),
                    "roc_curve_url": f"{settings.MEDIA_URL}reports/roc_curve.png",
                    "roc_curve_exists": reports["roc_curve_exists"],
                    "training_status": _get_training_status(),
                    "train_url": reverse("admin:training-trigger"),
                    "status_url": reverse("admin:training-status"),
                    "artifacts": artifacts_status,
                }
            }
        )
        return context

    def get_urls(self):
        urls = super().get_urls()
        custom = [
            path("training/trigger/", self.admin_view(self.trigger_training), name="training-trigger"),
            path("training/status/", self.admin_view(self.training_status), name="training-status"),
            path("", self.admin_view(self.index), name="index"),
        ]
        return custom + urls

    def index(self, request: HttpRequest, extra_context=None):
        context = self.each_context(request)
        if extra_context:
            context.update(extra_context)
        return TemplateResponse(request, "admin/index.html", context)

    def trigger_training(self, request: HttpRequest):
        if not request.user.is_superuser:
            return HttpResponseForbidden("Only superusers can trigger training.")
        if request.method != "POST":
            return JsonResponse({"ok": False, "message": "POST required."}, status=405)
        status = _get_training_status()
        if status.get("status") == "RUNNING":
            return JsonResponse({"ok": False, "message": "Training already running."}, status=409)
        thread = threading.Thread(target=_run_training, daemon=True)
        thread.start()
        return JsonResponse({"ok": True, "message": "Training started."})

    def training_status(self, request: HttpRequest):
        status = _get_training_status()
        status["log_tail"] = _tail_lines(TRAIN_LOG_PATH, max_lines=20)
        return JsonResponse(status)


admin_site = ScamAdminSite(name="scam_admin")
