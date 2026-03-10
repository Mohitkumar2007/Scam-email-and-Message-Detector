import argparse
import copy
import json
import random
import sys
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from sklearn.metrics import accuracy_score, f1_score, classification_report, confusion_matrix, roc_curve, auc
from sklearn.model_selection import train_test_split
from torch import nn
from torch.utils.data import DataLoader, Dataset

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.append(str(PROJECT_ROOT))

from detector.text_utils import clean_text  # noqa: E402
from ml.text_model import (  # noqa: E402
    TextClassifier,
    TransformerClassifier,
    build_vocab,
    load_vocab,
    save_vocab,
    tokenize,
)


def _seed_everything(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def _coerce_label(series: pd.Series) -> pd.Series:
    if series.dtype.kind in {"i", "u", "b"}:
        return series.astype(int)
    if series.dtype.kind == "f":
        return series.fillna(0).astype(int)
    lowered = series.astype(str).str.lower()
    return lowered.str.contains("phishing|scam|spam").astype(int)


def _combine_text(df: pd.DataFrame) -> pd.Series:
    if "text_combined" in df.columns:
        return df["text_combined"].astype(str)
    if "Email Text" in df.columns:
        return df["Email Text"].astype(str)
    parts = []
    if "subject" in df.columns:
        parts.append(df["subject"].astype(str))
    if "body" in df.columns:
        parts.append(df["body"].astype(str))
    if parts:
        return parts[0].str.cat(parts[1:], sep=" ", na_rep=" ")
    raise ValueError("No recognizable text columns found")


def load_data_from_csv(csv_path: Path):
    df = pd.read_csv(csv_path)
    if "Email Type" in df.columns:
        df = df[["Email Text", "Email Type"]].dropna()
        text = df["Email Text"].astype(str)
        labels = df["Email Type"].str.lower().str.contains("phishing").astype(int)
        return text.tolist(), labels.tolist()

    if "label" in df.columns:
        text = _combine_text(df)
        labels = _coerce_label(df["label"])
        mask = text.notna() & labels.notna()
        return text[mask].tolist(), labels[mask].astype(int).tolist()

    raise ValueError(f"Unsupported schema in {csv_path.name}")


def load_data(data_paths):
    all_texts = []
    all_labels = []
    for path in data_paths:
        texts, labels = load_data_from_csv(path)
        all_texts.extend(texts)
        all_labels.extend(labels)
    return all_texts, all_labels


def log_metrics(log_path: Path, payload: dict):
    log_path.parent.mkdir(parents=True, exist_ok=True)
    with log_path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(payload) + "\n")


def save_reports(report_dir: Path, labels: list[float], probs: list[float]) -> dict:
    report_dir.mkdir(parents=True, exist_ok=True)
    preds = [1 if p >= 0.5 else 0 for p in probs]

    cm = confusion_matrix(labels, preds, labels=[0, 1])
    cm_path = report_dir / "confusion_matrix.csv"
    with cm_path.open("w", encoding="utf-8") as f:
        f.write("label_0,label_1\n")
        f.write(f"{cm[0,0]},{cm[0,1]}\n")
        f.write(f"{cm[1,0]},{cm[1,1]}\n")

    fpr, tpr, thresholds = roc_curve(labels, probs)
    roc_auc = auc(fpr, tpr)
    roc_path = report_dir / "roc_curve.csv"
    with roc_path.open("w", encoding="utf-8") as f:
        f.write("fpr,tpr,threshold\n")
        for i in range(len(fpr)):
            f.write(f"{fpr[i]},{tpr[i]},{thresholds[i]}\n")

    fig_path = report_dir / "roc_curve.png"
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        plt.figure(figsize=(6, 5))
        plt.plot(fpr, tpr, label=f"AUC={roc_auc:.4f}")
        plt.plot([0, 1], [0, 1], linestyle="--", color="gray")
        plt.xlabel("False Positive Rate")
        plt.ylabel("True Positive Rate")
        plt.title("ROC Curve")
        plt.legend(loc="lower right")
        plt.tight_layout()
        plt.savefig(fig_path, dpi=150)
        plt.close()
    except Exception:
        fig_path = None

    return {
        "confusion_matrix_csv": str(cm_path),
        "roc_curve_csv": str(roc_path),
        "roc_curve_png": str(fig_path) if fig_path else None,
        "roc_auc": roc_auc,
    }


class TextDataset(Dataset):
    def __init__(self, texts: list[str], labels: list[int], vocab, max_len: int):
        self.texts = texts
        self.labels = labels
        self.vocab = vocab
        self.max_len = max_len

    def __len__(self) -> int:
        return len(self.texts)

    def __getitem__(self, idx: int):
        tokens = tokenize(self.texts[idx])
        input_ids = self.vocab.encode(tokens, self.max_len)
        return torch.tensor(input_ids, dtype=torch.long), torch.tensor(self.labels[idx], dtype=torch.float32)


def _resolve_data_paths(data_arg: str | None, data_dir: str | None):
    if data_dir:
        paths = sorted(Path(data_dir).glob("*.csv"))
        if not paths:
            raise ValueError(f"No CSV files found in {data_dir}")
        return paths
    if data_arg:
        data_path = Path(data_arg)
        if data_path.is_dir():
            paths = sorted(data_path.glob("*.csv"))
            if not paths:
                raise ValueError(f"No CSV files found in {data_arg}")
            return paths
        return [data_path]
    default_dir = Path("datasets")
    paths = sorted(default_dir.glob("*.csv"))
    if not paths:
        raise ValueError("No CSV files found in datasets")
    return paths


def _compute_loss(model: nn.Module, loader: DataLoader, device: torch.device, criterion: nn.Module) -> float:
    model.eval()
    running_loss = 0.0
    with torch.no_grad():
        for input_ids, labels in loader:
            input_ids = input_ids.to(device)
            labels = labels.to(device)
            logits = model(input_ids)
            loss = criterion(logits, labels)
            running_loss += loss.item() * input_ids.size(0)
    return running_loss / len(loader.dataset)


def _collect_probs(model: nn.Module, loader: DataLoader, device: torch.device):
    model.eval()
    all_labels = []
    all_probs = []
    with torch.no_grad():
        for input_ids, labels in loader:
            input_ids = input_ids.to(device)
            labels = labels.to(device)
            logits = model(input_ids)
            probs = torch.sigmoid(logits)
            all_labels.extend(labels.cpu().numpy().tolist())
            all_probs.extend(probs.cpu().numpy().tolist())
    return all_labels, all_probs


def _evaluate(model: nn.Module, loader: DataLoader, device: torch.device):
    all_labels, all_probs = _collect_probs(model, loader, device)
    preds = [1 if p >= 0.5 else 0 for p in all_probs]
    acc = accuracy_score(all_labels, preds)
    f1 = f1_score(all_labels, preds)
    report = classification_report(all_labels, preds, digits=4)
    return acc, f1, report, all_labels, all_probs


def train_and_save(
    data_paths,
    model_path: Path,
    vocab_path: Path,
    config_path: Path,
    log_path: Path | None,
    *,
    model_type: str,
    max_vocab: int,
    min_freq: int,
    max_len: int,
    embedding_dim: int,
    hidden_dim: int,
    num_layers: int,
    bidirectional: bool,
    dropout: float,
    num_heads: int,
    ff_dim: int,
    batch_size: int,
    epochs: int,
    val_split: float,
    patience: int,
    lr: float,
    seed: int,
    report_dir: Path,
):
    _seed_everything(seed)
    texts, labels = load_data(data_paths)
    texts = [clean_text(t) for t in texts]
    X_train_full, X_test, y_train_full, y_test = train_test_split(
        texts, labels, test_size=0.2, random_state=42, stratify=labels
    )

    if val_split > 0:
        X_train, X_val, y_train, y_val = train_test_split(
            X_train_full,
            y_train_full,
            test_size=val_split,
            random_state=42,
            stratify=y_train_full,
        )
    else:
        X_train, y_train = X_train_full, y_train_full
        X_val, y_val = [], []

    vocab = build_vocab(X_train, max_vocab=max_vocab, min_freq=min_freq)
    save_vocab(vocab, vocab_path)

    train_ds = TextDataset(X_train, y_train, vocab, max_len)
    test_ds = TextDataset(X_test, y_test, vocab, max_len)
    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True)
    test_loader = DataLoader(test_ds, batch_size=batch_size)
    val_loader = None
    if X_val:
        val_ds = TextDataset(X_val, y_val, vocab, max_len)
        val_loader = DataLoader(val_ds, batch_size=batch_size)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    if model_type == "transformer":
        if embedding_dim % num_heads != 0:
            raise ValueError("embedding_dim must be divisible by num_heads for transformer")
        model = TransformerClassifier(
            vocab_size=vocab.size,
            embedding_dim=embedding_dim,
            num_layers=num_layers,
            num_heads=num_heads,
            ff_dim=ff_dim,
            max_len=max_len,
            dropout=dropout,
        ).to(device)
    else:
        model = TextClassifier(
            vocab_size=vocab.size,
            embedding_dim=embedding_dim,
            hidden_dim=hidden_dim,
            num_layers=num_layers,
            bidirectional=bidirectional,
            dropout=dropout,
        ).to(device)

    criterion = nn.BCEWithLogitsLoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=lr)

    best_state = None
    best_val_loss = float("inf")
    patience_left = patience

    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        for input_ids, labels in train_loader:
            input_ids = input_ids.to(device)
            labels = labels.to(device)
            optimizer.zero_grad()
            logits = model(input_ids)
            loss = criterion(logits, labels)
            loss.backward()
            optimizer.step()
            running_loss += loss.item() * input_ids.size(0)
        avg_loss = running_loss / len(train_loader.dataset)
        if val_loader:
            val_loss = _compute_loss(model, val_loader, device, criterion)
            print(f"Epoch {epoch}/{epochs} - loss: {avg_loss:.4f} - val_loss: {val_loss:.4f}")
            if val_loss < best_val_loss:
                best_val_loss = val_loss
                best_state = copy.deepcopy(model.state_dict())
                patience_left = patience
            else:
                patience_left -= 1
                if patience_left <= 0:
                    print("Early stopping triggered.")
                    break
        else:
            print(f"Epoch {epoch}/{epochs} - loss: {avg_loss:.4f}")

    if best_state is not None:
        model.load_state_dict(best_state)

    acc, f1, report, labels_test, probs_test = _evaluate(model, test_loader, device)
    print(f"Accuracy: {acc:.4f}")
    print(f"F1 Score: {f1:.4f}")
    print(report)

    report_paths = save_reports(report_dir, labels_test, probs_test)

    model_path.parent.mkdir(parents=True, exist_ok=True)
    torch.save({"state_dict": model.state_dict()}, model_path)

    config_path.parent.mkdir(parents=True, exist_ok=True)
    config = {
        "model_type": model_type,
        "max_len": max_len,
        "embedding_dim": embedding_dim,
        "hidden_dim": hidden_dim,
        "num_layers": num_layers,
        "bidirectional": bidirectional,
        "dropout": dropout,
        "num_heads": num_heads,
        "ff_dim": ff_dim,
    }
    with config_path.open("w", encoding="utf-8") as f:
        json.dump(config, f)

    print(f"Saved model to {model_path}")
    print(f"Saved vocab to {vocab_path}")
    print(f"Saved config to {config_path}")

    if log_path:
        log_metrics(
            log_path,
            {
                "timestamp": datetime.now(timezone.utc).isoformat(),
                "datasets": [str(p) for p in data_paths],
                "num_samples": len(texts),
                "train_samples": len(X_train),
                "validation_samples": len(X_val),
                "test_samples": len(X_test),
                "accuracy": acc,
                "f1": f1,
                "training": {
                    "epochs": epochs,
                    "batch_size": batch_size,
                    "val_split": val_split,
                    "patience": patience,
                    "learning_rate": lr,
                    "seed": seed,
                    "max_vocab": max_vocab,
                    "min_freq": min_freq,
                },
                "config": {
                    "model_type": model_type,
                    "max_len": max_len,
                    "embedding_dim": embedding_dim,
                    "hidden_dim": hidden_dim,
                    "num_layers": num_layers,
                    "bidirectional": bidirectional,
                    "dropout": dropout,
                    "num_heads": num_heads,
                    "ff_dim": ff_dim,
                    "vocab_size": vocab.size,
                },
                "model_path": str(model_path),
                "vocab_path": str(vocab_path),
                "config_path": str(config_path),
                "reports": report_paths,
            },
        )
        print(f"Logged metrics to {log_path}")


def main():
    parser = argparse.ArgumentParser(description="Train phishing email detector model (PyTorch)")
    parser.add_argument("--data", help="Path to CSV dataset (single file)")
    parser.add_argument("--data-dir", help="Path to directory containing multiple CSV datasets")
    parser.add_argument("--model-out", default="models/torch_model.pt", help="Output path for model weights")
    parser.add_argument("--vocab-out", default="models/vocab.json", help="Output path for vocab")
    parser.add_argument("--config-out", default="models/model_config.json", help="Output path for model config")
    parser.add_argument("--log-path", default="logs/training_metrics.jsonl", help="Metrics log path")
    parser.add_argument("--model", choices=["lstm", "transformer"], default="lstm", help="Model type")
    parser.add_argument("--max-vocab", type=int, default=30000, help="Max vocab size")
    parser.add_argument("--min-freq", type=int, default=2, help="Min token frequency")
    parser.add_argument("--max-len", type=int, default=300, help="Max sequence length")
    parser.add_argument("--embedding-dim", type=int, default=128, help="Embedding dimension")
    parser.add_argument("--hidden-dim", type=int, default=128, help="LSTM hidden dimension")
    parser.add_argument("--num-layers", type=int, default=2, help="LSTM layers")
    parser.add_argument("--bidirectional", action="store_true", help="Use bidirectional LSTM")
    parser.add_argument("--dropout", type=float, default=0.3, help="Dropout")
    parser.add_argument("--num-heads", type=int, default=4, help="Transformer attention heads")
    parser.add_argument("--ff-dim", type=int, default=256, help="Transformer feedforward dimension")
    parser.add_argument("--batch-size", type=int, default=64, help="Batch size")
    parser.add_argument("--epochs", type=int, default=5, help="Epochs")
    parser.add_argument("--val-split", type=float, default=0.1, help="Validation split from training set")
    parser.add_argument("--patience", type=int, default=2, help="Early stopping patience")
    parser.add_argument("--lr", type=float, default=1e-3, help="Learning rate")
    parser.add_argument("--seed", type=int, default=42, help="Random seed")
    parser.add_argument("--report-dir", default="reports", help="Directory for confusion matrix and ROC reports")
    args = parser.parse_args()

    data_paths = _resolve_data_paths(args.data, args.data_dir)
    train_and_save(
        data_paths,
        Path(args.model_out),
        Path(args.vocab_out),
        Path(args.config_out),
        Path(args.log_path) if args.log_path else None,
        model_type=args.model,
        max_vocab=args.max_vocab,
        min_freq=args.min_freq,
        max_len=args.max_len,
        embedding_dim=args.embedding_dim,
        hidden_dim=args.hidden_dim,
        num_layers=args.num_layers,
        bidirectional=args.bidirectional,
        dropout=args.dropout,
        num_heads=args.num_heads,
        ff_dim=args.ff_dim,
        batch_size=args.batch_size,
        epochs=args.epochs,
        val_split=args.val_split,
        patience=args.patience,
        lr=args.lr,
        seed=args.seed,
        report_dir=Path(args.report_dir),
    )


if __name__ == "__main__":
    main()
