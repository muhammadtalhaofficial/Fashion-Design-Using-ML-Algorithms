"""Train the fit classifier with a from-scratch Random Forest and compare all
models head-to-head (baseline / Logistic Regression / Decision Tree / Random Forest).

Same dataset, split (seed 42), sqrt-balanced weighting and feature pipeline as the
other models — only the estimator changes.

Run:
  backend/.venv/Scripts/python.exe ml/07_random_forest/train.py
"""

from __future__ import annotations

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
from common.np_ml import (
    LABELS,
    RandomForest,
    balanced_weights,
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
ARTIFACTS = ROOT / "ml" / "07_random_forest" / "artifacts"
LR_JSON = ROOT / "ml" / "01_logistic_regression" / "artifacts" / "fit_model.json"
DT_JSON = ROOT / "ml" / "06_decision_tree" / "artifacts" / "fit_tree.json"


def sqrt_weights(y, k):
    counts = np.bincount(y, minlength=k).astype(float)
    cw = np.sqrt(len(y) / (k * np.where(counts == 0, 1, counts)))
    return cw[y]


def comparison_svg(rows, order, path: Path):
    metrics = ["accuracy", "balanced_accuracy", "macro_f1"]
    labels = ["Accuracy", "Balanced acc", "Macro-F1"]
    colors = {"Majority baseline": "#b9b0a2", "Logistic Reg.": "#8c8ff0",
              "Decision Tree": "#9ec6ad", "Random Forest": "#43765a"}
    W, H, pad, gap = 720, 300, 50, 26
    gw = (W - pad * 2) / len(metrics)
    bw = (gw - gap) / len(order)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="sans-serif">',
             f'<rect width="{W}" height="{H}" fill="#f4f1ea"/>',
             f'<text x="{W/2}" y="26" text-anchor="middle" font-size="15" font-weight="700" fill="#1a1714">Fit classifier — model comparison (test)</text>']
    base = H - 44
    for gi in range(5):
        yv = gi / 4
        y = 50 + (1 - yv) * (base - 50)
        parts.append(f'<line x1="{pad}" x2="{W-pad}" y1="{y:.0f}" y2="{y:.0f}" stroke="rgba(26,23,20,0.08)"/>')
        parts.append(f'<text x="{pad-8}" y="{y+4:.0f}" text-anchor="end" font-size="10" fill="#8a8075">{yv:.2f}</text>')
    for mi, metric in enumerate(metrics):
        gx = pad + mi * gw
        for bi, name in enumerate(order):
            v = rows[name].get(metric, 0)
            bh = v * (base - 50)
            x = gx + gap / 2 + bi * bw
            parts.append(f'<rect x="{x:.0f}" y="{base-bh:.0f}" width="{bw-3:.0f}" height="{bh:.0f}" rx="2" fill="{colors[name]}"/>')
            parts.append(f'<text x="{x+(bw-3)/2:.0f}" y="{base-bh-4:.0f}" text-anchor="middle" font-size="8" fill="#1a1714">{v:.2f}</text>')
        parts.append(f'<text x="{gx+gw/2:.0f}" y="{base+16:.0f}" text-anchor="middle" font-size="11" fill="#1a1714">{labels[mi]}</text>')
    lx = pad
    for name in order:
        parts.append(f'<rect x="{lx}" y="{H-14}" width="10" height="10" rx="2" fill="{colors[name]}"/>')
        parts.append(f'<text x="{lx+14}" y="{H-5}" font-size="10" fill="#1a1714">{name}</text>')
        lx += 160
    parts.append("</svg>")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(parts), encoding="utf-8")


def main():
    print("Loading + cleaning data...")
    rows = load_clean()
    y = encode_labels(rows, TARGET)
    tr, va, te = stratified_split(y, (0.70, 0.15, 0.15), seed=SEED)
    size_stats = fit_size_stats(rows, tr)
    apply_deviations(rows, size_stats)
    rows_tr = [rows[i] for i in tr]

    params = fit_preprocessor(rows_tr, NUMERIC_FEATURES, CATEGORICAL_FEATURES, top_k=25)
    X = transform(rows, params)
    Xtr, Xva, Xte = X[tr], X[va], X[te]
    ytr, yva, yte = y[tr], y[va], y[te]
    sw = balanced_weights(ytr, len(LABELS))

    print(f"Training Random Forest (bootstrap + feature subsampling) on {len(tr):,} rows...")
    forest = RandomForest(n_estimators=30, max_depth=16, min_leaf=80, n_bins=48,
                          max_features=8, n_classes=len(LABELS), seed=SEED)
    forest.fit(Xtr, ytr, sample_weight=sw,
               progress=lambda t, n: (print(f"  tree {t}/{n}") if t % 5 == 0 or t == n else None))
    print(f"forest: {forest.n_estimators} trees, total_nodes={sum(t.n_nodes_ for t in forest.trees_)}")

    # Tune per-class decision weights on VALIDATION to maximise macro-F1 (no test leak).
    dw = tune_decision_weights(yva, forest.predict_proba(Xva))
    print(f"decision weights (val-tuned, [small,fit,large]): {dw.round(3).tolist()}")

    proba = forest.predict_proba(Xte)
    pred = (proba * dw).argmax(axis=1)
    cm = confusion(yte, pred, len(LABELS))
    rep = class_report(cm)
    ce = round(cross_entropy(yte, proba), 4)
    rf_metrics = {
        "accuracy": round(rep["accuracy"], 4),
        "balanced_accuracy": round(rep["balanced_accuracy"], 4),
        "macro_f1": round(rep["macro_f1"], 4),
        "weighted_f1": round(rep["weighted_f1"], 4),
        "cross_entropy": ce,
    }
    majority = int(np.bincount(ytr, minlength=len(LABELS)).argmax())
    baseline_acc = round(float((yte == majority).mean()), 4)

    print("\n=== Random Forest (test) ===", rf_metrics)
    for i, lab in enumerate(LABELS):
        r = rep[i]
        print(f"  {lab:>6}: precision={r['precision']:.3f} recall={r['recall']:.3f} f1={r['f1']:.3f} support={r['support']:,}")
    print("confusion", LABELS, "\n", cm)

    lr = json.loads(LR_JSON.read_text(encoding="utf-8"))["metrics"]["test"] if LR_JSON.exists() else {}
    dt = json.loads(DT_JSON.read_text(encoding="utf-8"))["metrics"]["test"] if DT_JSON.exists() else {}
    baseline = {"accuracy": baseline_acc, "balanced_accuracy": 0.3333, "macro_f1": round(0.84 / 3, 4)}

    print("\n============== HEAD-TO-HEAD (test) ==============")
    print(f"{'metric':<18}{'baseline':>11}{'LogReg':>11}{'DecTree':>11}{'Forest':>11}")
    for m in ["accuracy", "balanced_accuracy", "macro_f1", "weighted_f1", "cross_entropy"]:
        vals = [baseline.get(m, "—"), lr.get(m, "—"), dt.get(m, "—"), rf_metrics.get(m, "—")]
        cells = "".join(f"{v:>11.4f}" if isinstance(v, (int, float)) else f"{str(v):>11}" for v in vals)
        print(f"{m:<18}{cells}")

    # --- persist model + comparison ---
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    blob = {
        "model": "random_forest",
        "task": "clothing fit classification",
        "dataset": "RentTheRunway (UCSD McAuley / Misra et al. 2018)",
        "rows_used": len(rows),
        "target": TARGET,
        "classes": LABELS,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "preprocessor": params,
        "size_stats": size_stats,
        "hyperparameters": {"n_estimators": forest.n_estimators, "max_depth": forest.max_depth,
                            "min_leaf": forest.min_leaf, "max_features": forest.max_features,
                            "n_bins": forest.n_bins, "class_weight": "balanced", "seed": SEED},
        "decision_weights": dw.tolist(),
        "trained_at": date.today().isoformat(),
        "metrics": {"test": rf_metrics, "baseline_accuracy": baseline_acc},
        "per_class_test": {LABELS[i]: {k: round(v, 3) if isinstance(v, float) else v for k, v in rep[i].items()} for i in range(len(LABELS))},
        "confusion_matrix_test": cm.tolist(),
        **forest.to_dict(),
    }
    (ARTIFACTS / "fit_forest.json").write_text(json.dumps(blob), encoding="utf-8")

    def winner(metric, cand):
        return max(cand, key=lambda kk: cand[kk].get(metric, 0))

    models = {"baseline": baseline, "logistic_regression": lr, "decision_tree": dt, "random_forest": rf_metrics}
    comparison = {
        "dataset": blob["dataset"],
        "test_rows": int(len(te)),
        "baseline": baseline,
        "logistic_regression": lr,
        "decision_tree": dt,
        "random_forest": rf_metrics,
        "active_model": "random_forest",
        "winner_by": {m: winner(m, models) for m in ["accuracy", "balanced_accuracy", "macro_f1"]},
        "trained_at": date.today().isoformat(),
    }
    (ARTIFACTS / "comparison.json").write_text(json.dumps(comparison, indent=2), encoding="utf-8")
    comparison_svg(
        {"Majority baseline": baseline, "Logistic Reg.": lr, "Decision Tree": dt, "Random Forest": rf_metrics},
        ["Majority baseline", "Logistic Reg.", "Decision Tree", "Random Forest"],
        ARTIFACTS / "comparison.svg",
    )
    print(f"\nSaved: {ARTIFACTS}/fit_forest.json, comparison.json, comparison.svg")


if __name__ == "__main__":
    main()
