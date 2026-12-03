"""Demand forecasting with from-scratch Linear Regression on RentTheRunway rentals.

Technique 02 (Linear Regression), demand variant served live today. The H&M
transactions file is 3.5 GB and gated behind a Kaggle competition login, so this
script derives the demand series from data already on disk: the ~192k RentTheRunway
rentals each carry a `review_date`, which is a real interaction timestamp. We
aggregate rentals into a WEEKLY units series and fit a trend + yearly-seasonality
linear model with TIME-AWARE validation (train on earlier weeks, test on later —
no leakage), then forecast ahead with a confidence band.

This writes the same artifact shape as train.py (the H&M version), so the backend
`/api/ai/demand-model` endpoint and the admin Forecast card serve it unchanged. When
the H&M CSV is downloaded, run train.py to overwrite with the H&M model.

Run:
  backend/.venv/Scripts/python.exe ml/02_linear_regression/train_rtr.py
"""

from __future__ import annotations

import json
import math
import os
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT / "ml"))

import numpy as np

from common.np_ml import LinearRegression, mae, r2, rmse

RAW_JSON = (
    ROOT
    / "ml/dataset/Clothing Fit Dataset for Size Recommendation"
    / "renttherunway_final_data.json/renttherunway_final_data.json"
)
WEEKLY_CSV = ROOT / "ml/datasets/cleaned/rtr_demand_weekly.csv"
ARTIFACTS = ROOT / "ml/02_linear_regression/artifacts"
HORIZON = 12  # weeks to forecast ahead
MATURE_FROM_YEAR = 2015  # RTR is a near-zero cold-start pre-2015; model the mature regime


def aggregate_weekly() -> list[dict]:
    """Stream the raw RentTheRunway JSON into a sorted weekly units series."""
    if not RAW_JSON.exists():
        raise FileNotFoundError(f"RentTheRunway raw JSON not found at:\n  {RAW_JSON}")

    import csv

    buckets: dict[tuple[int, int], dict] = {}
    rows = parsed = 0
    print(f"Streaming {RAW_JSON.name} ...")
    with open(RAW_JSON, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            rows += 1
            try:
                rec = json.loads(line)
                d = datetime.strptime(rec["review_date"], "%B %d, %Y").date()
            except (ValueError, KeyError, json.JSONDecodeError):
                continue
            iso = d.isocalendar()  # (year, week, weekday)
            key = (iso[0], iso[1])
            b = buckets.get(key)
            if b is None:
                b = buckets[key] = {"units": 0, "year": iso[0], "week": iso[1]}
            b["units"] += 1
            parsed += 1
    print(f"Parsed {parsed:,}/{rows:,} rentals across {len(buckets):,} weeks.")

    series = [buckets[k] for k in sorted(buckets)]
    # Model the mature regime only: pre-2015 RTR is a near-zero cold-start
    # (1-2 rentals/week) that no trend can sensibly join to the later plateau.
    series = [b for b in series if b["year"] >= MATURE_FROM_YEAR]
    # Trim the first/last weeks (usually partial) to avoid skew.
    series = series[1:-1] if len(series) > 4 else series
    WEEKLY_CSV.parent.mkdir(parents=True, exist_ok=True)
    with open(WEEKLY_CSV, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["year", "week", "units"])
        w.writeheader()
        for b in series:
            w.writerow({k: b[k] for k in ["year", "week", "units"]})
    return series


def features(t_norm: float, woy: int) -> list[float]:
    """Cubic trend basis + two yearly-seasonality harmonics.

    The trend is a polynomial basis (t, t², t³) — still linear in the parameters,
    exactly like the sin/cos seasonality — so a single straight line isn't forced
    across RentTheRunway's growth-then-plateau (S-curve) demand. `t_norm` is clamped
    to 1.0 when forecasting so the cubic can't explode past the observed range: the
    trend holds at its final level and only seasonality varies ahead."""
    t = min(t_norm, 1.0)
    ang = 2 * math.pi * (woy - 1) / 52.0
    return [t, t * t, t * t * t,
            math.sin(ang), math.cos(ang), math.sin(2 * ang), math.cos(2 * ang)]


def main():
    series = aggregate_weekly()
    n = len(series)
    if n < 20:
        raise SystemExit(f"Only {n} weeks aggregated — need a fuller history to forecast.")

    units = np.array([b["units"] for b in series], dtype=float)
    X = np.array([features(i / n, series[i]["week"]) for i in range(n)], dtype=float)

    # Time-aware split: earlier 80% train, later 20% test (chronological).
    n_tr = int(n * 0.8)
    Xtr, ytr = X[:n_tr], units[:n_tr]
    Xte, yte = X[n_tr:], units[n_tr:]

    model = LinearRegression(l2=1.0).fit(Xtr, ytr)
    pred_te = model.predict(Xte)
    metrics = {
        "mae": round(mae(yte, pred_te), 1),
        "rmse": round(rmse(yte, pred_te), 1),
        "r2": round(r2(yte, pred_te), 4),
        "mae_pct": float(round(mae(yte, pred_te) / yte.mean() * 100, 1)),
    }
    resid_std = float(np.std(units - model.predict(X)))

    print(f"\nWeeks: {n} (train {n_tr}, test {n - n_tr})")
    print("Test metrics:", metrics)

    fitted = model.predict(X)
    last_week = series[-1]["week"]
    forecast = []
    for h in range(1, HORIZON + 1):
        woy = ((last_week - 1 + h) % 52) + 1
        t_norm = (n - 1 + h) / n
        yhat = float(model.predict(np.array([features(t_norm, woy)]))[0])
        forecast.append({
            "week_ahead": h,
            "predicted_units": round(yhat),
            "lower": round(yhat - 1.96 * resid_std),
            "upper": round(yhat + 1.96 * resid_std),
        })

    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    blob = {
        "model": "linear_regression",
        "task": "demand forecasting (weekly units)",
        "dataset": "RentTheRunway rentals (UCSD McAuley Lab) — weekly units by review_date, 2015+",
        "dataset_note": "H&M transactions is the production source; this derives demand "
                        "transparently from RentTheRunway interaction timestamps (data on disk). "
                        "Modelled on the mature 2015+ regime; pre-2015 is a near-zero cold-start.",
        "weeks": n,
        "split": {"train": n_tr, "test": n - n_tr, "strategy": "time-aware (chronological)"},
        "feature_names": ["trend", "trend_sq", "trend_cu", "sin_1y", "cos_1y", "sin_2y", "cos_2y"],
        "coef": model.coef_.tolist(),  # [bias, trend, ...]
        "l2": model.l2,
        "mature_from_year": MATURE_FROM_YEAR,
        "resid_std": round(resid_std, 1),
        "metrics": metrics,
        "trained_at": datetime.today().date().isoformat(),
        "total_units": int(units.sum()),
        "history": [
            {"year": series[i]["year"], "week": series[i]["week"],
             "actual": int(units[i]), "fitted": round(float(fitted[i]))}
            for i in range(n)
        ],
        "forecast": forecast,
        "note": "Trend + yearly seasonality (2 harmonics), time-aware validation.",
    }
    (ARTIFACTS / "demand_lr.json").write_text(json.dumps(blob), encoding="utf-8")
    print(f"Saved: {ARTIFACTS}/demand_lr.json  (history {n} weeks + {HORIZON}-week forecast)")


if __name__ == "__main__":
    main()
