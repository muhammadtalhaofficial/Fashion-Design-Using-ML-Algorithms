"""Inference for the trained Random Forest fit classifier (numpy only).

Reuses the shared feature engineering + transform, bins with the forest's global
edges, then averages the leaf distributions across all trees.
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
    / "07_random_forest"
    / "artifacts"
    / "fit_forest.json"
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


def _leaf_dist(tree: dict, bins: list[int]) -> list[float]:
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

    trees = model["trees"]
    agg = np.zeros(len(model["classes"]))
    for tree in trees:
        agg += np.array(_leaf_dist(tree, bins), dtype=float)
    probs_arr = agg / len(trees)

    classes = model["classes"]
    probs = apply_decision_weights(probs_arr, classes, model)
    top = max(classes, key=lambda c: probs[c])
    test = model["metrics"]["test"]

    return {
        "status": "ok",
        "fit": top,
        "probabilities": probs,
        "confidence": probs[top],
        "trained": True,
        "method": f"random forest ({model.get('n_estimators', len(trees))} trees)",
        "model": "Random Forest",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }
