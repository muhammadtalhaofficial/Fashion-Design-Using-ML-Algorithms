"""Train the fit classifier with a from-scratch Decision Tree (CART) and compare
it head-to-head with the Logistic Regression baseline.

Same dataset, same leakage-safe split (seed 42), same sqrt-balanced weighting and
feature pipeline — only the model changes, so the comparison is fair.

Run:
  backend/.venv/Scripts/python.exe ml/06_decision_tree/train.py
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
    DecisionTree,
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
ARTIFACTS = ROOT / "ml" / "06_decision_tree" / "artifacts"
LR_METRICS = ROOT / "ml" / "01_logistic_regression" / "artifacts" / "fit_model.json"


def sqrt_weights(y, k):
    counts = np.bincount(y, minlength=k).astype(float)
    cw = np.sqrt(len(y) / (k * np.where(counts == 0, 1, counts)))
    return cw[y]


def comparison_svg(rows, path: Path):
    """Grouped bar chart: baseline vs LR vs DT across 3 metrics (pure SVG)."""
    metrics = ["accuracy", "balanced_accuracy", "macro_f1"]
    labels = ["Accuracy", "Balanced acc", "Macro-F1"]
    models = [("Majority baseline", "#b9b0a2"), ("Logistic Reg.", "#8c8ff0"), ("Decision Tree", "#6c9a7f")]
    W, H, pad, gap = 640, 300, 50, 26
    gw = (W - pad * 2) / len(metrics)
    bw = (gw - gap) / len(models)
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
        for bi, (name, color) in enumerate(models):
            v = rows[name][metric]
            bh = v * (base - 50)
            x = gx + gap / 2 + bi * bw
            parts.append(f'<rect x="{x:.0f}" y="{base-bh:.0f}" width="{bw-4:.0f}" height="{bh:.0f}" rx="2" fill="{color}"/>')
            parts.append(f'<text x="{x+(bw-4)/2:.0f}" y="{base-bh-4:.0f}" text-anchor="middle" font-size="9" fill="#1a1714">{v:.2f}</text>')
        parts.append(f'<text x="{gx+gw/2:.0f}" y="{base+16:.0f}" text-anchor="middle" font-size="11" fill="#1a1714">{labels[mi]}</text>')
    lx = pad
    for name, color in models:
        parts.append(f'<rect x="{lx}" y="{H-14}" width="10" height="10" rx="2" fill="{color}"/>')
        parts.append(f'<text x="{lx+14}" y="{H-5}" font-size="10" fill="#1a1714">{name}</text>')
        lx += 150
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

    print(f"Training Decision Tree (CART, weighted Gini) on {len(tr):,} rows...")
    tree = DecisionTree(max_depth=14, min_leaf=120, n_bins=48, n_classes=len(LABELS), seed=SEED)
    tree.fit(Xtr, ytr, sample_weight=sw)
    print(f"tree: nodes={tree.n_nodes_}  depth_reached={tree.max_reached_}")

    # Tune per-class decision weights on VALIDATION to maximise macro-F1 (no test leak).
    dw = tune_decision_weights(yva, tree.predict_proba(Xva))
    print(f"decision weights (val-tuned, [small,fit,large]): {dw.round(3).tolist()}")

    proba = tree.predict_proba(Xte)
    pred = (proba * dw).argmax(axis=1)
    cm = confusion(yte, pred, len(LABELS))
    rep = class_report(cm)
    ce = round(cross_entropy(yte, proba), 4)

    dt_metrics = {
        "accuracy": round(rep["accuracy"], 4),
        "balanced_accuracy": round(rep["balanced_accuracy"], 4),
        "macro_f1": round(rep["macro_f1"], 4),
        "weighted_f1": round(rep["weighted_f1"], 4),
        "cross_entropy": ce,
    }
    majority = int(np.bincount(ytr, minlength=len(LABELS)).argmax())
    baseline_acc = round(float((yte == majority).mean()), 4)

    print("\n=== Decision Tree (test) ===", dt_metrics)
    print("Per-class (test):")
    for i, lab in enumerate(LABELS):
        r = rep[i]
        print(f"  {lab:>6}: precision={r['precision']:.3f} recall={r['recall']:.3f} f1={r['f1']:.3f} support={r['support']:,}")
    print("confusion", LABELS, "\n", cm)

    # Head-to-head with the saved LR metrics.
    lr_metrics = None
    if LR_METRICS.exists():
        lr_metrics = json.loads(LR_METRICS.read_text(encoding="utf-8"))["metrics"]["test"]

    print("\n================ HEAD-TO-HEAD (test) ================")
    hdr = f"{'metric':<18}{'baseline':>12}{'LogReg':>12}{'DecTree':>12}"
    print(hdr)
    for m in ["accuracy", "balanced_accuracy", "macro_f1", "weighted_f1", "cross_entropy"]:
        bval = baseline_acc if m == "accuracy" else (0.3333 if m == "balanced_accuracy" else "—")
        lval = lr_metrics.get(m, "—") if lr_metrics else "—"
        dval = dt_metrics[m]
        def f(x):
            return f"{x:>12.4f}" if isinstance(x, (int, float)) else f"{str(x):>12}"
        print(f"{m:<18}{f(bval)}{f(lval)}{f(dval)}")

    # --- persist ---
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    blob = {
        "model": "decision_tree",
        "task": "clothing fit classification",
        "dataset": "RentTheRunway (UCSD McAuley / Misra et al. 2018)",
        "rows_used": len(rows),
        "target": TARGET,
        "classes": LABELS,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "preprocessor": params,
        "size_stats": size_stats,
        "hyperparameters": {"max_depth": tree.max_depth, "min_leaf": tree.min_leaf,
                            "n_bins": tree.n_bins, "class_weight": "balanced", "seed": SEED},
        "decision_weights": dw.tolist(),
        "trained_at": date.today().isoformat(),
        "metrics": {"test": dt_metrics, "baseline_accuracy": baseline_acc},
        "per_class_test": {LABELS[i]: {k: round(v, 3) if isinstance(v, float) else v for k, v in rep[i].items()} for i in range(len(LABELS))},
        "confusion_matrix_test": cm.tolist(),
        **tree.to_dict(),
    }
    (ARTIFACTS / "fit_tree.json").write_text(json.dumps(blob), encoding="utf-8")

    comparison = {
        "dataset": blob["dataset"],
        "test_rows": int(len(te)),
        "baseline": {"accuracy": baseline_acc, "balanced_accuracy": 0.3333, "macro_f1": round(0.84 / 3, 4)},
        "logistic_regression": lr_metrics or {},
        "decision_tree": dt_metrics,
        "winner_by": {
            "accuracy": max_name(baseline_acc, lr_metrics, dt_metrics, "accuracy"),
            "balanced_accuracy": max_name(0.3333, lr_metrics, dt_metrics, "balanced_accuracy"),
            "macro_f1": max_name(0.28, lr_metrics, dt_metrics, "macro_f1"),
        },
        "trained_at": date.today().isoformat(),
    }
    (ARTIFACTS / "comparison.json").write_text(json.dumps(comparison, indent=2), encoding="utf-8")
    comparison_svg(
        {
            "Majority baseline": comparison["baseline"],
            "Logistic Reg.": {**(lr_metrics or {}), "accuracy": (lr_metrics or {}).get("accuracy", 0)},
            "Decision Tree": dt_metrics,
        },
        ARTIFACTS / "comparison.svg",
    )
    print(f"\nSaved: {ARTIFACTS}/fit_tree.json, comparison.json, comparison.svg")


def max_name(baseline, lr, dt, key):
    cand = {"baseline": baseline, "logistic_regression": (lr or {}).get(key, 0), "decision_tree": dt[key]}
    return max(cand, key=cand.get)


if __name__ == "__main__":
    main()
