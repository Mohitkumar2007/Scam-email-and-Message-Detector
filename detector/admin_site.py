import json
import threading
import time
from datetime import datetime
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


def _format_number(value: int | float | None, digits: int = 0) -> str:
    if value is None:
        return "-"
    if digits:
        return f"{value:,.{digits}f}"
    return f"{int(value):,}"


def _format_percent(value: float | None, digits: int = 2) -> str:
    if value is None:
        return "-"
    return f"{value * 100:.{digits}f}%"


def _format_bytes(value: int | None) -> str:
    if value is None:
        return "-"
    units = ["B", "KB", "MB", "GB"]
    size = float(value)
    unit = units[0]
    for next_unit in units:
        unit = next_unit
        if size < 1024 or unit == units[-1]:
            break
        size /= 1024
    return f"{size:.1f} {unit}"


def _format_timestamp(value: str | None) -> str:
    if not value:
        return "-"
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00")).strftime("%Y-%m-%d %H:%M:%S")
    except ValueError:
        return value


def _safe_stat(path: Path | None):
    if not path or not path.exists():
        return None
    try:
        return path.stat()
    except OSError:
        return None


def _read_json_file(path: Path) -> dict | None:
    if not path.exists():
        return None
    try:
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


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


def _load_vocab_size(path: Path) -> int | None:
    payload = _read_json_file(path)
    if not isinstance(payload, dict):
        return None
    return len(payload)


def _load_confusion_matrix(path: Path) -> dict[str, int] | None:
    if not path.exists():
        return None
    try:
        with path.open("r", encoding="utf-8") as f:
            rows = [line.strip().split(",") for line in f if line.strip()]
        if len(rows) < 3:
            return None
        tn, fp = map(int, rows[1])
        fn, tp = map(int, rows[2])
        return {"tn": tn, "fp": fp, "fn": fn, "tp": tp}
    except Exception:
        return None


def _safe_ratio(numerator: int, denominator: int) -> float | None:
    if denominator <= 0:
        return None
    return numerator / denominator


def _artifact_info(label: str, path: Path) -> dict[str, Any]:
    stat = _safe_stat(path)
    return {
        "label": label,
        "path": str(path),
        "exists": stat is not None,
        "size": _format_bytes(stat.st_size if stat else None),
        "modified_at": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(stat.st_mtime)) if stat else "-",
    }


def _dataset_inventory() -> list[dict[str, Any]]:
    datasets = []
    for item in Dataset.objects.order_by("-uploaded_at"):
        stat = _safe_stat(Path(item.file.path)) if item.file else None
        datasets.append(
            {
                "name": item.name,
                "file": item.file.name if item.file else "-",
                "uploaded_at": item.uploaded_at.strftime("%Y-%m-%d %H:%M"),
                "size": _format_bytes(stat.st_size if stat else None),
            }
        )
    return datasets


def _metric_card(label: str, value: str, hint: str, tone: str = "neutral") -> dict[str, str]:
    return {"label": label, "value": value, "hint": hint, "tone": tone}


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
        model_config = _read_json_file(settings.CONFIG_PATH) or {}
        logged_config = last_metrics.get("config", {}) or {}
        training_config = last_metrics.get("training", {}) or {}
        merged_config = {**model_config, **logged_config}
        vocab_size = merged_config.get("vocab_size") or _load_vocab_size(settings.VOCAB_PATH)

        reports = {
            "roc_curve": settings.BASE_DIR / "reports" / "roc_curve.png",
            "confusion_matrix": settings.BASE_DIR / "reports" / "confusion_matrix.csv",
        }
        roc_path = reports["roc_curve"]
        reports["roc_curve_exists"] = roc_path.exists()
        confusion = _load_confusion_matrix(reports["confusion_matrix"])

        tp = confusion["tp"] if confusion else 0
        tn = confusion["tn"] if confusion else 0
        fp = confusion["fp"] if confusion else 0
        fn = confusion["fn"] if confusion else 0
        total_evaluated = tp + tn + fp + fn
        precision = _safe_ratio(tp, tp + fp)
        recall = _safe_ratio(tp, tp + fn)
        specificity = _safe_ratio(tn, tn + fp)
        false_positive_rate = _safe_ratio(fp, fp + tn)

        datasets_used = [Path(path).name for path in last_metrics.get("datasets", [])]
        artifact_details = [
            _artifact_info("Model weights", settings.MODEL_PATH),
            _artifact_info("Vocabulary", settings.VOCAB_PATH),
            _artifact_info("Config", settings.CONFIG_PATH),
            _artifact_info("ROC curve", roc_path),
            _artifact_info("Confusion matrix", reports["confusion_matrix"]),
        ]

        metrics_cards = [
            _metric_card(
                "Accuracy",
                _format_percent(last_metrics.get("accuracy")),
                "Overall correctness on the held-out evaluation set.",
                "brand",
            ),
            _metric_card(
                "F1 score",
                _format_percent(last_metrics.get("f1")),
                "Balanced measure of precision and recall.",
                "brand",
            ),
            _metric_card(
                "ROC AUC",
                _format_percent(last_metrics.get("reports", {}).get("roc_auc")),
                "Separability between phishing and safe classes.",
                "safe",
            ),
            _metric_card(
                "Samples",
                _format_number(last_metrics.get("num_samples")),
                "Total messages merged across all training datasets.",
                "neutral",
            ),
        ]

        model_specs = [
            {"label": "Architecture", "value": str(merged_config.get("model_type", "lstm")).upper()},
            {"label": "Embedding dim", "value": _format_number(merged_config.get("embedding_dim"))},
            {"label": "Hidden dim", "value": _format_number(merged_config.get("hidden_dim"))},
            {"label": "Layers", "value": _format_number(merged_config.get("num_layers"))},
            {"label": "Bidirectional", "value": "Enabled" if merged_config.get("bidirectional") else "Disabled"},
            {"label": "Dropout", "value": f'{merged_config.get("dropout", "-")}'},
            {"label": "Heads", "value": _format_number(merged_config.get("num_heads"))},
            {"label": "Feedforward dim", "value": _format_number(merged_config.get("ff_dim"))},
            {"label": "Max length", "value": _format_number(merged_config.get("max_len"))},
            {"label": "Vocabulary size", "value": _format_number(vocab_size)},
        ]

        training_specs = [
            {"label": "Epoch budget", "value": _format_number(training_config.get("epochs"))},
            {"label": "Batch size", "value": _format_number(training_config.get("batch_size"))},
            {"label": "Learning rate", "value": str(training_config.get("learning_rate", "-"))},
            {"label": "Validation split", "value": str(training_config.get("val_split", "-"))},
            {"label": "Patience", "value": _format_number(training_config.get("patience"))},
            {"label": "Seed", "value": _format_number(training_config.get("seed"))},
            {"label": "Max vocab", "value": _format_number(training_config.get("max_vocab"))},
            {"label": "Min token freq", "value": _format_number(training_config.get("min_freq"))},
            {"label": "Train / Val / Test", "value": f'{_format_number(last_metrics.get("train_samples"))} / {_format_number(last_metrics.get("validation_samples"))} / {_format_number(last_metrics.get("test_samples"))}'},
        ]

        confusion_cards = [
            _metric_card("True negatives", _format_number(tn), "Legitimate emails correctly classified.", "neutral"),
            _metric_card("False positives", _format_number(fp), "Safe emails incorrectly flagged.", "danger"),
            _metric_card("False negatives", _format_number(fn), "Phishing emails missed by the model.", "danger"),
            _metric_card("True positives", _format_number(tp), "Phishing emails correctly caught.", "safe"),
        ]

        evaluation_cards = [
            _metric_card("Precision", _format_percent(precision), "How often a phishing prediction is correct.", "brand"),
            _metric_card("Recall", _format_percent(recall), "How many phishing emails the model catches.", "safe"),
            _metric_card("Specificity", _format_percent(specificity), "How well the model protects safe mail.", "safe"),
            _metric_card("False positive rate", _format_percent(false_positive_rate), "Noise introduced into analyst workflows.", "danger"),
        ]

        context.update(
            {
                "dashboard": {
                    "datasets_count": datasets_count,
                    "last_training_at": last_metrics.get("timestamp"),
                    "model_type": str(merged_config.get("model_type", "lstm")).upper(),
                    "accuracy": last_metrics.get("accuracy"),
                    "f1": last_metrics.get("f1"),
                    "roc_auc": last_metrics.get("reports", {}).get("roc_auc"),
                    "num_samples": last_metrics.get("num_samples"),
                    "roc_curve_url": f"{settings.MEDIA_URL}reports/roc_curve.png",
                    "roc_curve_exists": reports["roc_curve_exists"],
                    "training_status": _get_training_status(),
                    "train_url": reverse("admin:training-trigger"),
                    "status_url": reverse("admin:training-status"),
                    "metric_cards": metrics_cards,
                    "model_specs": model_specs,
                    "training_specs": training_specs,
                    "confusion_cards": confusion_cards,
                    "evaluation_cards": evaluation_cards,
                    "datasets_used": datasets_used,
                    "dataset_inventory": _dataset_inventory(),
                    "artifacts": artifact_details,
                    "total_evaluated": _format_number(total_evaluated),
                    "last_training_display": _format_timestamp(last_metrics.get("timestamp")),
                    "num_samples_display": _format_number(last_metrics.get("num_samples")),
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
