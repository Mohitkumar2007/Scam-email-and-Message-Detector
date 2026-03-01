import json
import re
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

import torch
from torch import nn


TOKEN_RE = re.compile(r"[A-Za-z0-9]+(?:'[A-Za-z0-9]+)?")


@dataclass(frozen=True)
class Vocab:
    token_to_id: dict
    pad_id: int = 0
    unk_id: int = 1

    @property
    def size(self) -> int:
        return len(self.token_to_id)

    def encode(self, tokens: Iterable[str], max_len: int) -> list[int]:
        ids = [self.token_to_id.get(token, self.unk_id) for token in tokens]
        if len(ids) >= max_len:
            return ids[:max_len]
        return ids + [self.pad_id] * (max_len - len(ids))


def tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower())


def build_vocab(texts: Iterable[str], max_vocab: int, min_freq: int) -> Vocab:
    counts: dict[str, int] = {}
    for text in texts:
        for token in tokenize(text):
            counts[token] = counts.get(token, 0) + 1

    specials = {"<pad>": 0, "<unk>": 1}
    sorted_tokens = sorted(
        (item for item in counts.items() if item[1] >= min_freq),
        key=lambda x: (-x[1], x[0]),
    )
    limited = sorted_tokens[: max(0, max_vocab - len(specials))]
    token_to_id = {token: idx for idx, (token, _) in enumerate(limited, start=len(specials))}
    token_to_id = {**specials, **token_to_id}
    return Vocab(token_to_id=token_to_id)


def save_vocab(vocab: Vocab, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        json.dump(vocab.token_to_id, f)


def load_vocab(path: Path) -> Vocab:
    with path.open("r", encoding="utf-8") as f:
        token_to_id = json.load(f)
    return Vocab(token_to_id=token_to_id)


class TextClassifier(nn.Module):
    def __init__(
        self,
        vocab_size: int,
        embedding_dim: int,
        hidden_dim: int,
        num_layers: int,
        bidirectional: bool,
        dropout: float,
    ) -> None:
        super().__init__()
        self.embedding = nn.Embedding(vocab_size, embedding_dim, padding_idx=0)
        self.lstm = nn.LSTM(
            embedding_dim,
            hidden_dim,
            num_layers=num_layers,
            bidirectional=bidirectional,
            batch_first=True,
            dropout=dropout if num_layers > 1 else 0.0,
        )
        out_dim = hidden_dim * (2 if bidirectional else 1)
        self.classifier = nn.Sequential(
            nn.Dropout(dropout),
            nn.Linear(out_dim, 1),
        )

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        embedded = self.embedding(input_ids)
        _, (hidden, _) = self.lstm(embedded)
        if self.lstm.bidirectional:
            last_hidden = torch.cat((hidden[-2], hidden[-1]), dim=1)
        else:
            last_hidden = hidden[-1]
        logits = self.classifier(last_hidden)
        return logits.squeeze(1)


class TransformerClassifier(nn.Module):
    def __init__(
        self,
        vocab_size: int,
        embedding_dim: int,
        num_layers: int,
        num_heads: int,
        ff_dim: int,
        max_len: int,
        dropout: float,
    ) -> None:
        super().__init__()
        self.max_len = max_len
        self.embedding = nn.Embedding(vocab_size, embedding_dim, padding_idx=0)
        self.position = nn.Embedding(max_len, embedding_dim)
        encoder_layer = nn.TransformerEncoderLayer(
            d_model=embedding_dim,
            nhead=num_heads,
            dim_feedforward=ff_dim,
            dropout=dropout,
            batch_first=True,
        )
        self.encoder = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.classifier = nn.Sequential(
            nn.Dropout(dropout),
            nn.Linear(embedding_dim, 1),
        )

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        batch_size, seq_len = input_ids.size()
        positions = torch.arange(seq_len, device=input_ids.device).unsqueeze(0).expand(batch_size, -1)
        embedded = self.embedding(input_ids) + self.position(positions)
        padding_mask = input_ids.eq(0)
        encoded = self.encoder(embedded, src_key_padding_mask=padding_mask)
        mask = (~padding_mask).unsqueeze(-1)
        summed = (encoded * mask).sum(dim=1)
        denom = mask.sum(dim=1).clamp(min=1)
        pooled = summed / denom
        logits = self.classifier(pooled)
        return logits.squeeze(1)
