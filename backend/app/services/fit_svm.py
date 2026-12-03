"""Inference for the trained linear SVM fit classifier (numpy only).

Decision scores = x·W + b per one-vs-rest class; softmax over scores gives the
(uncalibrated) probabilities the UI shows.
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
    / "03_svm"
    / "artifacts"
    / "fit_svm.json"
)


@lru_cache(maxsize=1)
def _load():
    if not ARTIFACT.exists():
        return None
    blob = json.loads(ARTIFACT.read_text(encoding="utf-8"))
    blob["_W"] = np.array(blob["weights"], dtype=float)
    blob["_b"] = np.array(blob["bias"], dtype=float)
    return blob


def is_ready() -> bool:
    return _load() is not None


def _softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()


def predict(payload: dict) -> dict:
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    row = _engineer(payload, model.get("size_stats"))
    x = _transform(row, model["preprocessor"])
    scores = x @ model["_W"] + model["_b"]
    proba = _softmax(scores)

    classes = model["classes"]
    probs = apply_decision_weights(proba, classes, model)
    top = max(classes, key=lambda c: probs[c])
    test = model["metrics"]["test"]

    return {
        "status": "ok",
        "fit": top,
        "probabilities": probs,
        "confidence": probs[top],
        "trained": True,
        "method": "linear SVM (one-vs-rest hinge loss)",
        "model": "SVM",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }
