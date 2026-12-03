"""Inference for the trained Gradient Boosting fit classifier (numpy only).

Accumulates learning_rate * leaf over every per-class tree, then softmax.
"""

from __future__ import annotations

import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np

from .fit_model import _engineer, _transform, apply_decision_weights

ARTIFACT = (
    Path(__file__).resolve().parents[3]
    / "ml"
    / "08_boosting"
    / "artifacts"
    / "fit_boost.json"
)


@lru_cache(maxsize=1)
def _load():
    if not ARTIFACT.exists():
        return None
    blob = json.loads(ARTIFACT.read_text(encoding="utf-8"))
    blob["_edges"] = [np.array(e, dtype=float) for e in blob["edges"]]
    return blob


def is_ready() -> bool:
    return _load() is not None


def _leaf_val(tree: dict, bins: list[int]) -> float:
    node = tree
    while not node["leaf"]:
        node = node["left"] if bins[node["feat"]] <= node["thr"] else node["right"]
    return node["val"]


def _softmax(scores):
    m = max(scores)
    exps = [math.exp(s - m) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]


def predict(payload: dict) -> dict:
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    row = _engineer(payload, model.get("size_stats"))
    x = _transform(row, model["preprocessor"])
    edges = model["_edges"]
    bins = [int(np.searchsorted(edges[j], x[j])) for j in range(len(x))]

    classes = model["classes"]
    lr = model["learning_rate"]
    F = [0.0] * len(classes)
    for round_trees in model["iterations"]:
        for kk, tree in enumerate(round_trees):
            F[kk] += lr * _leaf_val(tree, bins)
    proba = _softmax(F)

    probs = apply_decision_weights(proba, classes, model)
    top = max(classes, key=lambda c: probs[c])
    test = model["metrics"]["test"]

    return {
        "status": "ok",
        "fit": top,
        "probabilities": probs,
        "confidence": probs[top],
        "trained": True,
        "method": f"gradient boosting ({model.get('n_estimators', '?')} rounds)",
        "model": "Gradient Boosting",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }
