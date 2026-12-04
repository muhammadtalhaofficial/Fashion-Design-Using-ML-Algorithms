"""K-fold cross-validation across all eight ML techniques (numpy + stdlib only).

Answers the single-split limitation the report admits: instead of one 70/15/15
split, every fit classifier is evaluated with **stratified 5-fold CV**, and the
H&M demand model with **expanding-window (rolling-origin) time-series CV**. Each
fold is leakage-safe — the preprocessor, per-size deviation stats and decision
weights are all fit on that fold's training data only.

Reports mean +/- std per metric, so the numbers come with an honest error bar.

Run:
  backend/.venv/Scripts/python.exe ml/09_cross_validation/cross_validate.py
"""

from __future__ import annotations

import csv
import json
import math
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
    GradientBoosting,
    KNN,
    LinearRegression,
    LinearSVM,
    RandomForest,
    SoftmaxRegression,
    balanced_weights,
    class_report,
    confusion,
    encode_labels,
    fit_preprocessor,
    mae,
    r2,
    transform,
    tune_decision_weights,
)

SEED = 42
N_FOLDS = 5
ARTIFACTS = ROOT / "ml" / "09_cross_validation" / "artifacts"
WEEKLY_CSV = ROOT / "ml" / "datasets" / "cleaned" / "hm_demand_weekly.csv"
K = len(LABELS)


# --------------------------------------------------------------------- #
# Model registry: constructor + weight convention per technique          #
# --------------------------------------------------------------------- #
def _fit_softmax(Xtr, ytr):
    return SoftmaxRegression(n_classes=K, lr=0.5, l2=1e-4, epochs=150, batch_size=1024, seed=SEED).fit(
        Xtr, ytr, class_weight="balanced"
    )


def _fit_svm(Xtr, ytr):
    return LinearSVM(n_classes=K, lr=0.1, l2=1e-4, epochs=60, batch_size=2048, seed=SEED).fit(
        Xtr, ytr, sample_weight=balanced_weights(ytr, K)
    )


def _fit_knn(Xtr, ytr):
    return KNN(k=35, n_prototypes=8000, n_classes=K, seed=SEED).fit(Xtr, ytr)


def _fit_tree(Xtr, ytr):
    return DecisionTree(max_depth=14, min_leaf=120, n_bins=48, n_classes=K, seed=SEED).fit(
        Xtr, ytr, sample_weight=balanced_weights(ytr, K)
    )


def _fit_forest(Xtr, ytr):
    return RandomForest(n_estimators=30, max_depth=16, min_leaf=80, n_bins=48, max_features=8,
                        n_classes=K, seed=SEED).fit(Xtr, ytr, sample_weight=balanced_weights(ytr, K))


def _fit_boost(Xtr, ytr):
    return GradientBoosting(n_estimators=80, learning_rate=0.2, max_depth=3, min_leaf=300,
                            n_bins=32, n_classes=K, seed=SEED).fit(Xtr, ytr, sample_weight=balanced_weights(ytr, K))


MODELS = {
    "logistic_regression": _fit_softmax,
    "svm": _fit_svm,
    "knn": _fit_knn,
    "decision_tree": _fit_tree,
    "random_forest": _fit_forest,
    "gradient_boosting": _fit_boost,
}


# --------------------------------------------------------------------- #
# Stratified k-fold                                                      #
# --------------------------------------------------------------------- #
def stratified_folds(y, k, seed=SEED):
    rng = np.random.default_rng(seed)
    folds = [[] for _ in range(k)]
    for c in np.unique(y):
        idx = np.where(y == c)[0]
        rng.shuffle(idx)
        for j, i in enumerate(idx):
            folds[j % k].append(int(i))
    return [np.array(sorted(f)) for f in folds]


def _stratified_val_carve(y_sub, idx_sub, val_frac=0.1765, seed=SEED):
    """Carve a stratified validation slice out of a fold's training indices."""
    rng = np.random.default_rng(seed)
    train, val = [], []
    for c in np.unique(y_sub):
        pos = np.where(y_sub == c)[0]
        rng.shuffle(pos)
        n_val = max(1, int(round(val_frac * len(pos))))
        val += idx_sub[pos[:n_val]].tolist()
        train += idx_sub[pos[n_val:]].tolist()
    return np.array(train), np.array(val)


def cv_fit_classifiers(rows, y):
    folds = stratified_folds(y, N_FOLDS)
    per_model = {name: {"accuracy": [], "balanced_accuracy": [], "macro_f1": []} for name in MODELS}

    for fi in range(N_FOLDS):
        test_idx = folds[fi]
        trainval_idx = np.concatenate([folds[j] for j in range(N_FOLDS) if j != fi])
        tr_idx, va_idx = _stratified_val_carve(y[trainval_idx], trainval_idx, seed=SEED + fi)

        # Leakage-safe, refit per fold on TRAIN only:
        size_stats = fit_size_stats(rows, tr_idx)
        apply_deviations(rows, size_stats)                       # fills dev_* for all rows
        params = fit_preprocessor([rows[i] for i in tr_idx], NUMERIC_FEATURES, CATEGORICAL_FEATURES, top_k=25)
        X = transform(rows, params)
        Xtr, ytr = X[tr_idx], y[tr_idx]
        Xva, yva = X[va_idx], y[va_idx]
        Xte, yte = X[test_idx], y[test_idx]

        print(f"\n--- Fold {fi + 1}/{N_FOLDS}  (train {len(tr_idx):,} / val {len(va_idx):,} / test {len(test_idx):,}) ---")
        for name, fit_fn in MODELS.items():
            model = fit_fn(Xtr, ytr)
            dw = tune_decision_weights(yva, model.predict_proba(Xva))
            pred = (model.predict_proba(Xte) * dw).argmax(axis=1)
            rep = class_report(confusion(yte, pred, K))
            for m in per_model[name]:
                per_model[name][m].append(rep[m])
            print(f"  {name:<20} macro_f1={rep['macro_f1']:.4f}  acc={rep['accuracy']:.4f}")

    summary = {}
    for name, metrics in per_model.items():
        summary[name] = {
            m: {"mean": round(float(np.mean(v)), 4), "std": round(float(np.std(v)), 4),
                "folds": [round(float(x), 4) for x in v]}
            for m, v in metrics.items()
        }
    return summary


# --------------------------------------------------------------------- #
# Demand model — expanding-window (rolling-origin) time-series CV         #
# --------------------------------------------------------------------- #
def _features(t_norm: float, woy: int):
    ang = 2 * math.pi * (woy - 1) / 52.0
    return [t_norm, math.sin(ang), math.cos(ang), math.sin(2 * ang), math.cos(2 * ang)]


def cv_demand():
    if not WEEKLY_CSV.exists():
        return {"status": "weekly series not found — run ml/02_linear_regression/train.py first"}
    with open(WEEKLY_CSV, "r", encoding="utf-8") as f:
        series = [{"week": int(r["week"]), "units": int(r["units"])} for r in csv.DictReader(f)]
    n = len(series)
    units = np.array([s["units"] for s in series], dtype=float)
    X = np.array([_features(i / n, series[i]["week"]) for i in range(n)], dtype=float)

    min_train = int(n * 0.5)
    step = max(1, (n - min_train) // N_FOLDS)
    r2s, maes, folds = [], [], []
    for fi in range(N_FOLDS):
        tr_end = min_train + fi * step
        te_end = min_train + (fi + 1) * step if fi < N_FOLDS - 1 else n
        if tr_end >= n:
            break
        model = LinearRegression(l2=1.0).fit(X[:tr_end], units[:tr_end])
        pred = model.predict(X[tr_end:te_end])
        fr2, fmae = r2(units[tr_end:te_end], pred), mae(units[tr_end:te_end], pred)
        r2s.append(fr2)
        maes.append(fmae)
        folds.append({"train_weeks": tr_end, "test_weeks": int(te_end - tr_end),
                      "r2": round(fr2, 4), "mae": round(fmae, 1)})
        print(f"  demand fold {fi + 1}: train {tr_end}w -> test {te_end - tr_end}w  r2={fr2:.4f} mae={fmae:.0f}")

    mean_units = float(units.mean())
    return {
        "method": "expanding-window (rolling-origin) time-series CV",
        "weeks": n,
        "folds": folds,
        "r2_mean": round(float(np.mean(r2s)), 4),
        "r2_std": round(float(np.std(r2s)), 4),
        "mae_mean": round(float(np.mean(maes)), 1),
        "mae_pct_mean": round(float(np.mean(maes)) / mean_units * 100, 1),
    }


def main():
    print("Loading + cleaning RentTheRunway clothing-fit data...")
    rows = load_clean()
    y = encode_labels(rows, TARGET)
    print(f"{len(rows):,} rows · {N_FOLDS}-fold stratified CV across 6 classifiers (leakage-safe per fold)")

    fit_cv = cv_fit_classifiers(rows, y)

    print("\n=== Demand model — time-series CV (H&M weekly units) ===")
    demand_cv = cv_demand()

    out = {
        "generated_at": date.today().isoformat(),
        "n_folds": N_FOLDS,
        "fit_dataset": "RentTheRunway clothing-fit (UCSD McAuley / Misra et al. 2018)",
        "fit_rows": len(rows),
        "fit_classifiers": fit_cv,
        "demand_dataset": "H&M Personalized Fashion Recommendations (Kaggle)",
        "demand": demand_cv,
    }
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    (ARTIFACTS / "cv_results.json").write_text(json.dumps(out, indent=2), encoding="utf-8")

    print("\n================ CROSS-VALIDATED MACRO-F1 (mean +/- std) ================")
    ranked = sorted(fit_cv.items(), key=lambda kv: kv[1]["macro_f1"]["mean"], reverse=True)
    for name, s in ranked:
        mf = s["macro_f1"]
        print(f"  {name:<20} {mf['mean']:.4f} +/- {mf['std']:.4f}")
    if "r2_mean" in demand_cv:
        print(f"\n  demand (LR, time-series CV)  R2 {demand_cv['r2_mean']:.4f} +/- {demand_cv['r2_std']:.4f}"
              f"  |  MAE {demand_cv['mae_pct_mean']}% of mean")
    print(f"\nSaved: {ARTIFACTS / 'cv_results.json'}")


if __name__ == "__main__":
    main()
