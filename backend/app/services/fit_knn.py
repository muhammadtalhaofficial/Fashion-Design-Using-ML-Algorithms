"""Inference for the trained weighted k-NN fit classifier (numpy only).

Distance to every stored prototype, k nearest, vote = 1/distance x class weight.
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
    / "05_knn"
    / "artifacts"
    / "fit_knn.json"
)


@lru_cache(maxsize=1)
def _load():
    if not ARTIFACT.exists():
        return None
    blob = json.loads(ARTIFACT.read_text(encoding="utf-8"))
    blob["_Xp"] = np.array(blob["prototypes"], dtype=float)
    blob["_yp"] = np.array(blob["labels"], dtype=int)
    blob["_cw"] = np.array(blob["class_w"], dtype=float)
    return blob


def is_ready() -> bool:
    return _load() is not None


def predict(payload: dict) -> dict:
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    row = _engineer(payload, model.get("size_stats"))
    x = np.array(_transform(row, model["preprocessor"]), dtype=float)
    Xp = model["_Xp"]
    d2 = ((Xp - x) ** 2).sum(axis=1)
    k = int(model["k"])
    nn = np.argpartition(d2, k)[:k]
    nd = d2[nn]
    nl = model["_yp"][nn]
    w = (1.0 / (np.sqrt(nd) + 1e-6)) * model["_cw"][nl]

    classes = model["classes"]
    scores = np.array([w[nl == c].sum() for c in range(len(classes))])
    total = scores.sum() or 1.0
    proba = scores / total

    probs = apply_decision_weights(proba, classes, model)
    top = max(classes, key=lambda c: probs[c])
    test = model["metrics"]["test"]

    return {
        "status": "ok",
        "fit": top,
        "probabilities": probs,
        "confidence": probs[top],
        "trained": True,
        "method": f"weighted k-NN (k={k})",
        "model": "KNN",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }
