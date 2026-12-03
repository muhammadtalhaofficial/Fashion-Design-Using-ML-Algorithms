"""Inference for the trained Decision Tree fit classifier (numpy only).

Reuses the Logistic Regression service's feature engineering + transform, then
bins each feature with the tree's quantile edges and walks the saved tree.
"""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

import numpy as np

from .fit_model import _engineer, _transform, apply_decision_weights

ARTIFACT = (
    Path(__file__).resolve().parents[3]
    / "ml"
    / "06_decision_tree"
    / "artifacts"
    / "fit_tree.json"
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


def _traverse(tree: dict, bins: list[int]) -> list[float]:
    node = tree
    while not node["leaf"]:
        node = node["left"] if bins[node["feat"]] <= node["thr"] else node["right"]
    return node["dist"]


def predict(payload: dict) -> dict:
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    row = _engineer(payload, model.get("size_stats"))
    x = _transform(row, model["preprocessor"])
    edges = model["_edges"]
    bins = [int(np.searchsorted(edges[j], x[j])) for j in range(len(x))]
    dist = _traverse(model["tree"], bins)

    classes = model["classes"]
    probs = apply_decision_weights(dist, classes, model)
    top = max(classes, key=lambda c: probs[c])
    test = model["metrics"]["test"]

    return {
        "status": "ok",
        "fit": top,
        "probabilities": probs,
        "confidence": probs[top],
        "trained": True,
        "method": "decision tree (CART)",
        "model": "Decision Tree",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }
