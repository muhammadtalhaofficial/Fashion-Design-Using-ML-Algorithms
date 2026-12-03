"""Inference for the trained fit classifier (numpy only).

Loads the model + preprocessing params saved by ml/01_logistic_regression/train.py
and runs the same feature engineering + softmax forward pass. No pandas/sklearn,
so it works under this machine's Application Control policy.
"""

from __future__ import annotations

import json
import math
from functools import lru_cache
from pathlib import Path

import numpy as np

ARTIFACT = (
    Path(__file__).resolve().parents[3]
    / "ml"
    / "01_logistic_regression"
    / "artifacts"
    / "fit_model.json"
)

OTHER = "__other__"

# Mirrors ml/common/fit_data.py (kept local so the backend needs no ml/ on its path).
_CUP_ORDINAL = {
    "aa": 0, "a": 1, "b": 2, "c": 3, "d": 4, "dd": 5, "e": 5, "ddd": 6, "f": 6,
    "dddd": 7, "g": 7, "h": 8, "i": 9, "j": 10,
}
_DEV_BASE = ["weight_lbs", "bmi", "bust_band", "cup_num"]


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


def _engineer(payload: dict, size_stats: dict | None = None) -> dict:
    """Build the feature row exactly as ml/common/fit_data.clean does for one record.

    When `size_stats` (the model's train-only per-size means) is supplied, also fills
    the per-size deviation features dev_<metric> = metric - typical-for-its-size."""
    w = payload.get("weight_lbs")
    h = payload.get("height_in")
    size = payload.get("size")
    band = payload.get("bust_band")
    bmi = (703.0 * w / (h * h)) if (w and h) else None
    cup = (payload.get("bust_cup") or "").strip().lower() or None
    cup_num = _CUP_ORDINAL.get(cup) if cup else None

    def mul(a, b):
        return a * b if (a is not None and b is not None) else None

    row = {
        "weight_lbs": w,
        "height_in": h,
        "bmi": bmi,
        "age": payload.get("age"),
        "size": size,
        "bust_band": band,
        "size_sq": (size * size if size is not None else None),
        "size_x_weight": mul(size, w),
        "size_x_bmi": mul(size, bmi),
        "size_x_bust": mul(size, band),
        "cup_num": cup_num,
        "bust_vol": mul(band, cup_num),
        "size_x_cup": mul(size, cup_num),
        "bust_cup": cup,
        "body_type": (payload.get("body_type") or None),
        "category": (payload.get("category") or None),
        "rented_for": (payload.get("rented_for") or None),
    }
    for m in _DEV_BASE:
        row[f"dev_{m}"] = None
    if size_stats and size is not None:
        sk = str(int(round(size)))
        glob = size_stats.get("_global", {})
        for m in _DEV_BASE:
            v = row.get(m)
            if v is None:
                continue
            mu = size_stats.get(m, {}).get(sk)
            if mu is None:
                mu = glob.get(m)
            if mu is not None:
                row[f"dev_{m}"] = v - mu
    return row


def _transform(row: dict, pp: dict) -> np.ndarray:
    cols = []
    for feat in pp["numeric_order"]:
        p = pp["numeric"][feat]
        v = row.get(feat)
        v = p["median"] if v is None else v
        cols.append((v - p["mean"]) / p["std"])
    for feat in pp["categorical_order"]:
        vocab = pp["categorical"][feat]
        onehot = [0.0] * len(vocab)
        val = row.get(feat)
        val = OTHER if val is None else val
        idx = vocab.index(val) if val in vocab else vocab.index(OTHER)
        onehot[idx] = 1.0
        cols.extend(onehot)
    return np.array(cols, dtype=float)


def _softmax(z):
    z = z - z.max()
    e = np.exp(z)
    return e / e.sum()


def apply_decision_weights(proba, classes, model) -> dict:
    """Prior-adjust calibrated probabilities with the validation-tuned per-class
    decision weights. Multiplying the likelihood by the tuned weights and
    renormalising gives a posterior whose argmax IS the tuned decision, so the
    displayed probabilities stay consistent with the predicted label. Defaults to
    no adjustment ([1,1,1]) for older artifacts without decision_weights."""
    dw = model.get("decision_weights") or [1.0] * len(classes)
    adj = [float(proba[i]) * float(dw[i]) for i in range(len(classes))]
    s = sum(adj) or 1.0
    return {c: round(adj[i] / s, 4) for i, c in enumerate(classes)}


def predict(payload: dict) -> dict:
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    row = _engineer(payload, model.get("size_stats"))
    x = _transform(row, model["preprocessor"])
    proba = _softmax(x @ model["_W"] + model["_b"])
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
        "method": "multinomial logistic regression (gradient descent)",
        "model": "Logistic Regression",
        "model_metrics": {
            "accuracy": test["accuracy"],
            "balanced_accuracy": test["balanced_accuracy"],
            "macro_f1": test["macro_f1"],
            "trained_on_rows": model["rows_used"],
            "dataset": model["dataset"],
        },
    }


# Alpha store sizes -> approximate RentTheRunway numeric sizes.
ALPHA_TO_NUMERIC = {"XS": 2, "S": 6, "M": 10, "L": 14, "XL": 18, "XXL": 22}


def recommend_size(payload: dict, candidates: list[str]) -> dict:
    """Pick the alpha size whose predicted P(fit) is highest for this body."""
    model = _load()
    if model is None:
        return {"status": "model_not_connected"}

    results = []
    for alpha in candidates:
        num = ALPHA_TO_NUMERIC.get(alpha.upper())
        if num is None:
            continue
        pred = predict({**payload, "size": num})
        results.append({"size": alpha, "probabilities": pred["probabilities"]})
    if not results:
        return {"status": "model_not_connected"}

    best = max(results, key=lambda r: r["probabilities"]["fit"])
    return {
        "status": "ok",
        "recommendedSize": best["size"],
        "fitProbability": best["probabilities"]["fit"],
        "perSize": results,
        "trained": True,
        "method": "multinomial logistic regression (gradient descent)",
        "model_metrics": predict({**payload, "size": ALPHA_TO_NUMERIC[best["size"].upper()]})["model_metrics"],
    }
