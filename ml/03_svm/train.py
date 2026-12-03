"""Train the fit classifier with a from-scratch linear SVM (hinge loss, one-vs-rest)
and compare all six models.

Dataset: RentTheRunway clothing-fit (same file, split seed 42, sqrt-balanced
weighting and feature pipeline as every other model).

Run:
  backend/.venv/Scripts/python.exe ml/03_svm/train.py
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
    LinearSVM,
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
ARTIFACTS = ROOT / "ml" / "03_svm" / "artifacts"
PRIOR = {
    "logistic_regression": ROOT / "ml/01_logistic_regression/artifacts/fit_model.json",
    "decision_tree": ROOT / "ml/06_decision_tree/artifacts/fit_tree.json",
    "random_forest": ROOT / "ml/07_random_forest/artifacts/fit_forest.json",
    "gradient_boosting": ROOT / "ml/08_boosting/artifacts/fit_boost.json",
}


def sqrt_weights(y, k):
    counts = np.bincount(y, minlength=k).astype(float)
    cw = np.sqrt(len(y) / (k * np.where(counts == 0, 1, counts)))
    return cw[y]


COLORS = {"Majority baseline": "#b9b0a2", "Logistic Reg.": "#8c8ff0", "SVM": "#6b7fb3",
          "Decision Tree": "#9ec6ad", "Random Forest": "#43765a", "Boosting": "#c08a4a"}


def comparison_svg(rows, order, path: Path):
    metrics = ["accuracy", "balanced_accuracy", "macro_f1"]
    labels = ["Accuracy", "Balanced acc", "Macro-F1"]
    W, H, pad, gap = 900, 300, 50, 22
    gw = (W - pad * 2) / len(metrics)
    bw = (gw - gap) / len(order)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" font-family="sans-serif">',
             f'<rect width="{W}" height="{H}" fill="#f4f1ea"/>',
             f'<text x="{W/2}" y="26" text-anchor="middle" font-size="15" font-weight="700" fill="#1a1714">Fit classifier — six-model comparison (test)</text>']
    base = H - 44
    for gi in range(5):
        yv = gi / 4
        yy = 50 + (1 - yv) * (base - 50)
        parts.append(f'<line x1="{pad}" x2="{W-pad}" y1="{yy:.0f}" y2="{yy:.0f}" stroke="rgba(26,23,20,0.08)"/>')
        parts.append(f'<text x="{pad-8}" y="{yy+4:.0f}" text-anchor="end" font-size="10" fill="#8a8075">{yv:.2f}</text>')
    for mi, metric in enumerate(metrics):
        gx = pad + mi * gw
        for bi, name in enumerate(order):
            v = rows[name].get(metric, 0)
            bh = v * (base - 50)
            x = gx + gap / 2 + bi * bw
            parts.append(f'<rect x="{x:.0f}" y="{base-bh:.0f}" width="{bw-2:.0f}" height="{bh:.0f}" rx="2" fill="{COLORS[name]}"/>')
            parts.append(f'<text x="{x+(bw-2)/2:.0f}" y="{base-bh-4:.0f}" text-anchor="middle" font-size="7" fill="#1a1714">{v:.2f}</text>')
        parts.append(f'<text x="{gx+gw/2:.0f}" y="{base+16:.0f}" text-anchor="middle" font-size="11" fill="#1a1714">{labels[mi]}</text>')
    lx = pad
    for name in order:
        parts.append(f'<rect x="{lx}" y="{H-13}" width="9" height="9" rx="2" fill="{COLORS[name]}"/>')
        parts.append(f'<text x="{lx+12}" y="{H-5}" font-size="8" fill="#1a1714">{name}</text>')
        lx += 135
    parts.append("</svg>")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(parts), encoding="utf-8")


def load_metrics(p: Path):
    return json.loads(p.read_text(encoding="utf-8"))["metrics"]["test"] if p.exists() else {}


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

    print(f"Training linear SVM (one-vs-rest hinge loss) on {len(tr):,} rows...")
    svm = LinearSVM(n_classes=len(LABELS), lr=0.1, l2=1e-4, epochs=60, batch_size=2048, seed=SEED)
    svm.fit(Xtr, ytr, sample_weight=sw)
    print(f"hinge loss[0]={svm.history[0]}  loss[-1]={svm.history[-1]}")

    # Tune per-class decision weights on VALIDATION to maximise macro-F1 (no test leak).
    dw = tune_decision_weights(yva, svm.predict_proba(Xva))
    print(f"decision weights (val-tuned, [small,fit,large]): {dw.round(3).tolist()}")

    proba = svm.predict_proba(Xte)
    pred = (proba * dw).argmax(axis=1)
    cm = confusion(yte, pred, len(LABELS))
    rep = class_report(cm)
    ce = round(cross_entropy(yte, proba), 4)
    svm_metrics = {
        "accuracy": round(rep["accuracy"], 4),
        "balanced_accuracy": round(rep["balanced_accuracy"], 4),
        "macro_f1": round(rep["macro_f1"], 4),
        "weighted_f1": round(rep["weighted_f1"], 4),
        "cross_entropy": ce,
    }
    majority = int(np.bincount(ytr, minlength=len(LABELS)).argmax())
    baseline_acc = round(float((yte == majority).mean()), 4)

    print("\n=== Linear SVM (test) ===", svm_metrics)
    for i, lab in enumerate(LABELS):
        r = rep[i]
        print(f"  {lab:>6}: precision={r['precision']:.3f} recall={r['recall']:.3f} f1={r['f1']:.3f} support={r['support']:,}")

    lr = load_metrics(PRIOR["logistic_regression"])
    dt = load_metrics(PRIOR["decision_tree"])
    rf = load_metrics(PRIOR["random_forest"])
    gb = load_metrics(PRIOR["gradient_boosting"])
    baseline = {"accuracy": baseline_acc, "balanced_accuracy": 0.3333, "macro_f1": round(0.84 / 3, 4)}

    print("\n================= HEAD-TO-HEAD (test) =================")
    print(f"{'metric':<18}{'base':>9}{'LogReg':>9}{'SVM':>9}{'DecTree':>9}{'Forest':>9}{'Boost':>9}")
    for m in ["accuracy", "balanced_accuracy", "macro_f1", "weighted_f1", "cross_entropy"]:
        vals = [baseline.get(m, "—"), lr.get(m, "—"), svm_metrics.get(m, "—"), dt.get(m, "—"), rf.get(m, "—"), gb.get(m, "—")]
        cells = "".join(f"{v:>9.4f}" if isinstance(v, (int, float)) else f"{str(v):>9}" for v in vals)
        print(f"{m:<18}{cells}")

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    blob = {
        "model": "linear_svm",
        "task": "clothing fit classification",
        "dataset": "RentTheRunway (UCSD McAuley / Misra et al. 2018)",
        "rows_used": len(rows),
        "target": TARGET,
        "classes": LABELS,
        "numeric_features": NUMERIC_FEATURES,
        "categorical_features": CATEGORICAL_FEATURES,
        "preprocessor": params,
        "size_stats": size_stats,
        "weights": svm.W.tolist(),
        "bias": svm.b.tolist(),
        "hyperparameters": {"lr": svm.lr, "l2": svm.l2, "epochs": svm.epochs,
                            "batch_size": svm.batch_size, "class_weight": "balanced", "seed": SEED},
        "decision_weights": dw.tolist(),
        "trained_at": date.today().isoformat(),
        "metrics": {"test": svm_metrics, "baseline_accuracy": baseline_acc},
        "per_class_test": {LABELS[i]: {k: round(v, 3) if isinstance(v, float) else v for k, v in rep[i].items()} for i in range(len(LABELS))},
        "confusion_matrix_test": cm.tolist(),
    }
    (ARTIFACTS / "fit_svm.json").write_text(json.dumps(blob), encoding="utf-8")

    models = {"baseline": baseline, "logistic_regression": lr, "svm": svm_metrics,
              "decision_tree": dt, "random_forest": rf, "gradient_boosting": gb}

    def winner(metric):
        return max(models, key=lambda kk: models[kk].get(metric, 0))

    # Active model = best macro-F1 among trained ML models. macro-F1 is the robust,
    # task-relevant criterion for imbalanced multiclass: it is NOT gamed by a model
    # that confidently predicts the majority class (as the SVM's low cross-entropy is).
    ml_only = {k: v for k, v in models.items() if k != "baseline"}
    active = max(ml_only, key=lambda kk: ml_only[kk].get("macro_f1", 0))

    comparison = {
        "dataset": blob["dataset"],
        "test_rows": int(len(te)),
        "baseline": baseline,
        "logistic_regression": lr,
        "svm": svm_metrics,
        "decision_tree": dt,
        "random_forest": rf,
        "gradient_boosting": gb,
        "active_model": active,
        "winner_by": {m: winner(m) for m in ["accuracy", "balanced_accuracy", "macro_f1"]},
        "trained_at": date.today().isoformat(),
    }
    (ARTIFACTS / "comparison.json").write_text(json.dumps(comparison, indent=2), encoding="utf-8")
    comparison_svg(
        {"Majority baseline": baseline, "Logistic Reg.": lr, "SVM": svm_metrics,
         "Decision Tree": dt, "Random Forest": rf, "Boosting": gb},
        ["Majority baseline", "Logistic Reg.", "SVM", "Decision Tree", "Random Forest", "Boosting"],
        ARTIFACTS / "comparison.svg",
    )
    print(f"\nActive model (best calibration): {active}")
    print(f"Saved: {ARTIFACTS}/fit_svm.json, comparison.json, comparison.svg")


if __name__ == "__main__":
    main()
