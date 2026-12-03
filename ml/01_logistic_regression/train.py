"""Train the fit classifier — multinomial logistic regression via gradient descent.

Pure numpy + stdlib (pandas/scikit-learn are blocked by this machine's
Application Control policy). Pipeline:
  raw -> clean -> EDA -> stratified split -> fit preprocessing on TRAIN only
  -> gradient-descent training -> evaluate vs majority baseline -> save model.

Run:
  backend/.venv/Scripts/python.exe ml/01_logistic_regression/train.py
"""

from __future__ import annotations

import csv
import json
import os
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT / "ml"))

import numpy as np

from common.fit_data import (
    CATEGORICAL_FEATURES,
    NUMERIC_FEATURES,
    TARGET,
    apply_deviations,
    fit_size_stats,
    load_clean,
)
from common import np_ml
from common.np_ml import (
    LABELS,
    SoftmaxRegression,
    class_report,
    confusion,
    cross_entropy,
    encode_labels,
    fit_preprocessor,
    stratified_split,
    transform,
    tune_decision_weights,
)

SEED = 42
ARTIFACTS = ROOT / "ml" / "01_logistic_regression" / "artifacts"
CLEANED = ROOT / "ml" / "datasets" / "cleaned"


def eda(rows) -> dict:
    print("\n=== EDA ===")
    print(f"rows={len(rows):,}")
    dist = {}
    for r in rows:
        dist[r[TARGET]] = dist.get(r[TARGET], 0) + 1
    print("target distribution:", dist)

    missing, numeric_summary = {}, {}
    for feat in NUMERIC_FEATURES:
        vals = np.array([r[feat] for r in rows if r[feat] is not None], dtype=float)
        missing[feat] = round(1 - len(vals) / len(rows), 3)
        if vals.size:
            numeric_summary[feat] = {
                "min": round(float(vals.min()), 1),
                "median": round(float(np.median(vals)), 1),
                "mean": round(float(vals.mean()), 1),
                "max": round(float(vals.max()), 1),
            }
    for feat in CATEGORICAL_FEATURES:
        present = sum(1 for r in rows if r[feat] is not None)
        missing[feat] = round(1 - present / len(rows), 3)
    print("missing fraction:", missing)
    print("numeric summary:", json.dumps(numeric_summary, indent=0))
    return {"target_distribution": dist, "missing_fraction": missing, "numeric_summary": numeric_summary}


def write_clean_csv(rows) -> None:
    CLEANED.mkdir(parents=True, exist_ok=True)
    cols = NUMERIC_FEATURES + CATEGORICAL_FEATURES + [TARGET]
    with open(CLEANED / "renttherunway_clean.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        for r in rows:
            w.writerow({c: ("" if r[c] is None else r[c]) for c in cols})


def write_confusion_svg(cm, labels, path: Path) -> None:
    """Row-normalised confusion matrix as a self-contained SVG (no matplotlib)."""
    n = len(labels)
    cell, pad = 90, 70
    w = pad + n * cell + 30
    h = pad + n * cell + 20
    row_tot = cm.sum(axis=1)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" font-family="sans-serif">',
        f'<rect width="{w}" height="{h}" fill="#f4f1ea"/>',
        f'<text x="{pad + n*cell/2}" y="26" text-anchor="middle" font-size="15" font-weight="700" fill="#1a1714">Fit classifier — confusion (row %)</text>',
        f'<text x="{pad + n*cell/2}" y="46" text-anchor="middle" font-size="11" fill="#8a8075">Predicted →</text>',
    ]
    for i in range(n):
        parts.append(f'<text x="{pad + i*cell + cell/2}" y="{pad-8}" text-anchor="middle" font-size="12" fill="#1a1714">{labels[i]}</text>')
        parts.append(f'<text x="{pad-10}" y="{pad + i*cell + cell/2}" text-anchor="end" font-size="12" fill="#1a1714">{labels[i]}</text>')
        for j in range(n):
            frac = cm[i, j] / row_tot[i] if row_tot[i] else 0
            x, y = pad + j * cell, pad + i * cell
            op = 0.12 + 0.85 * frac
            fg = "#ffffff" if frac > 0.5 else "#1a1714"
            parts.append(f'<rect x="{x}" y="{y}" width="{cell-4}" height="{cell-4}" rx="4" fill="#6c9a7f" fill-opacity="{op:.2f}" stroke="#d2c8b6"/>')
            parts.append(f'<text x="{x + (cell-4)/2}" y="{y + cell/2 - 4}" text-anchor="middle" font-size="15" font-weight="700" fill="{fg}">{frac*100:.0f}%</text>')
            parts.append(f'<text x="{x + (cell-4)/2}" y="{y + cell/2 + 14}" text-anchor="middle" font-size="10" fill="{fg}">{cm[i, j]:,}</text>')
    parts.append("</svg>")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(parts), encoding="utf-8")


def main() -> None:
    print("Loading + cleaning RentTheRunway clothing-fit data...")
    rows = load_clean()
    eda_summary = eda(rows)
    write_clean_csv(rows)

    y = encode_labels(rows, TARGET)
    tr, va, te = stratified_split(y, (0.70, 0.15, 0.15), seed=SEED)
    # Per-size body-deviation features: fit stats on TRAIN only, then fill every row.
    size_stats = fit_size_stats(rows, tr)
    apply_deviations(rows, size_stats)
    rows_tr = [rows[i] for i in tr]
    print(f"\nsplit: train={len(tr):,}  val={len(va):,}  test={len(te):,}")

    # Fit preprocessing on TRAIN only, then transform each split.
    params = fit_preprocessor(rows_tr, NUMERIC_FEATURES, CATEGORICAL_FEATURES, top_k=25)
    print(f"feature vector width = {params['n_features']}")
    X = transform(rows, params)
    Xtr, Xva, Xte = X[tr], X[va], X[te]
    ytr, yva, yte = y[tr], y[va], y[te]

    CLASS_WEIGHT = "balanced"
    print(f"Training multinomial logistic regression (gradient descent, class_weight={CLASS_WEIGHT})...")
    model = SoftmaxRegression(n_classes=len(LABELS), lr=0.5, l2=1e-4, epochs=150, batch_size=1024, seed=SEED)
    model.fit(Xtr, ytr, class_weight=CLASS_WEIGHT)
    print(f"loss[0]={model.history[0]}  loss[-1]={model.history[-1]}  (epochs={len(model.history)})")

    # Tune per-class decision weights on VALIDATION to maximise macro-F1 (no test leak).
    dw = tune_decision_weights(yva, model.predict_proba(Xva))
    print(f"decision weights (val-tuned, [small,fit,large]): {dw.round(3).tolist()}")

    def evaluate(Xs, ys):
        proba = model.predict_proba(Xs)
        pred = (proba * dw).argmax(axis=1)
        cm = confusion(ys, pred, len(LABELS))
        rep = class_report(cm)
        return cm, rep, round(cross_entropy(ys, proba), 4)

    cm_va, rep_va, ce_va = evaluate(Xva, yva)
    cm_te, rep_te, ce_te = evaluate(Xte, yte)

    # Majority-class baseline.
    majority = int(np.bincount(ytr, minlength=len(LABELS)).argmax())
    baseline_acc = float((yte == majority).mean())

    def fmt(rep):
        return {
            "accuracy": round(rep["accuracy"], 4),
            "balanced_accuracy": round(rep["balanced_accuracy"], 4),
            "macro_f1": round(rep["macro_f1"], 4),
            "weighted_f1": round(rep["weighted_f1"], 4),
        }

    print("\n=== Validation ===", fmt(rep_va), "cross_entropy", ce_va)
    print("=== Test ===", fmt(rep_te), "cross_entropy", ce_te)
    print(f"=== Majority-class baseline (test): accuracy={round(baseline_acc,4)}, "
          f"balanced_accuracy=0.3333 (predicts '{LABELS[majority]}') ===")
    print("\nPer-class (test):")
    for i, lab in enumerate(LABELS):
        r = rep_te[i]
        print(f"  {lab:>6}: precision={r['precision']:.3f} recall={r['recall']:.3f} "
              f"f1={r['f1']:.3f} support={r['support']:,}")
    print("confusion (rows=actual, cols=pred) order", LABELS, "\n", cm_te)

    # --- Persist artifacts -------------------------------------------------
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    model_blob = {
        "model": "multinomial_logistic_regression",
        "trained_by": "gradient_descent",
        "task": "clothing fit classification",
        "dataset": "RentTheRunway (UCSD McAuley / Misra et al. 2018)",
        "rows_used": len(rows),
        "target": TARGET,
        "classes": LABELS,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "preprocessor": params,
        "size_stats": size_stats,
        "weights": model.W.tolist(),
        "bias": model.b.tolist(),
        "hyperparameters": {"lr": model.lr, "l2": model.l2, "epochs": model.epochs,
                            "batch_size": model.batch_size, "seed": SEED, "class_weight": CLASS_WEIGHT},
        "decision_weights": dw.tolist(),
        "training_loss_history": model.history,
        "split": {"train": int(len(tr)), "val": int(len(va)), "test": int(len(te))},
        "trained_at": date.today().isoformat(),
        "metrics": {
            "validation": {**fmt(rep_va), "cross_entropy": ce_va},
            "test": {**fmt(rep_te), "cross_entropy": ce_te},
            "baseline_accuracy": round(baseline_acc, 4),
        },
        "per_class_test": {
            LABELS[i]: {k: round(v, 3) if isinstance(v, float) else v for k, v in rep_te[i].items()}
            for i in range(len(LABELS))
        },
        "confusion_matrix_test": cm_te.tolist(),
        "eda": eda_summary,
        "note": "Baseline fit classifier; leakage-safe (rating/review/id fields excluded).",
    }
    (ARTIFACTS / "fit_model.json").write_text(json.dumps(model_blob, indent=2), encoding="utf-8")
    np.savez(ARTIFACTS / "fit_model_weights.npz", W=model.W, b=model.b)
    write_confusion_svg(cm_te, LABELS, ARTIFACTS / "confusion_matrix.svg")

    print(f"\nSaved artifacts to {ARTIFACTS}")
    print("  - fit_model.json (weights + preprocessing + metrics)")
    print("  - fit_model_weights.npz, confusion_matrix.svg")


if __name__ == "__main__":
    main()
