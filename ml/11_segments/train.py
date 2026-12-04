"""Customer segmentation — from-scratch K-Means (numpy + stdlib only).

Clusters H&M customers (customers.csv) on age + engagement signals (club member,
fashion-news, active flag) into K segments, then labels each segment from its
centroid so the admin can see *who* the customers are.

Run (after the H&M download):
  backend/.venv/Scripts/python.exe ml/11_segments/train.py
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

import numpy as np

CUSTOMERS_CANDIDATES = [
    ROOT / "ml/dataset/H&M Personalized Fashion Recommendations/customers.csv/customers.csv",
    ROOT / "ml/datasets/raw/customers.csv",
]
ARTIFACTS = ROOT / "ml" / "11_segments" / "artifacts"
K = 4
SEED = 42
MAX_ROWS = 400_000  # a large sample keeps K-Means fast and representative


def load_customers():
    path = next((p for p in CUSTOMERS_CANDIDATES if p.exists()), None)
    if path is None:
        raise SystemExit("customers.csv not found under the H&M dataset folder.")
    ages, active, news, club = [], [], [], []
    with open(path, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            try:
                age = float(row["age"]) if row.get("age") else None
            except ValueError:
                age = None
            if age is None or not (15 <= age <= 100):
                continue
            ages.append(age)
            active.append(1.0 if (row.get("Active") or "").strip() == "1.0" else 0.0)
            news.append(0.0 if (row.get("fashion_news_frequency") or "NONE").strip() in ("NONE", "") else 1.0)
            club.append(1.0 if (row.get("club_member_status") or "").strip() == "ACTIVE" else 0.0)
            if len(ages) >= MAX_ROWS:
                break
    return (np.array(ages), np.array(active), np.array(news), np.array(club))


def kmeans(X, k, iters=40, seed=SEED):
    rng = np.random.default_rng(seed)
    # k-means++ style seeding
    centers = [X[rng.integers(len(X))]]
    for _ in range(k - 1):
        d2 = np.min(((X[:, None, :] - np.array(centers)[None, :, :]) ** 2).sum(axis=2), axis=1)
        probs = d2 / d2.sum()
        centers.append(X[rng.choice(len(X), p=probs)])
    C = np.array(centers)
    for _ in range(iters):
        d2 = ((X[:, None, :] - C[None, :, :]) ** 2).sum(axis=2)
        assign = d2.argmin(axis=1)
        newC = np.array([X[assign == j].mean(axis=0) if np.any(assign == j) else C[j] for j in range(k)])
        if np.allclose(newC, C):
            C = newC
            break
        C = newC
    return C, assign


def label_segment(age, active_pct, news_pct, club_pct):
    tier = "Young" if age < 30 else "Mid" if age < 48 else "Older"
    eng = "highly engaged" if (news_pct + club_pct) / 2 > 0.5 else "occasional" if active_pct > 0.2 else "low-engagement"
    return f"{tier} · {eng}"


def main():
    print("Loading H&M customers...")
    ages, active, news, club = load_customers()
    n = len(ages)
    print(f"{n:,} customers with valid age")

    # Standardize age; engagement flags are already 0/1.
    age_mean, age_std = float(ages.mean()), float(ages.std()) or 1.0
    X = np.column_stack([(ages - age_mean) / age_std, active, news, club])

    print(f"K-Means (k={K}) from scratch...")
    C, assign = kmeans(X, K)

    segments = []
    for j in range(K):
        mask = assign == j
        size = int(mask.sum())
        if size == 0:
            continue
        seg_age = float(ages[mask].mean())
        seg_active = float(active[mask].mean())
        seg_news = float(news[mask].mean())
        seg_club = float(club[mask].mean())
        segments.append({
            "id": j,
            "label": label_segment(seg_age, seg_active, seg_news, seg_club),
            "size": size,
            "pct": round(size / n * 100, 1),
            "avg_age": round(seg_age, 1),
            "active_pct": round(seg_active * 100, 1),
            "news_pct": round(seg_news * 100, 1),
            "club_pct": round(seg_club * 100, 1),
        })
    segments.sort(key=lambda s: s["size"], reverse=True)

    for s in segments:
        print(f"  {s['label']:<26} n={s['size']:>7,} ({s['pct']}%) age~{s['avg_age']} news {s['news_pct']}%")

    blob = {
        "model": "kmeans",
        "task": "customer segmentation",
        "dataset": "H&M Personalized Fashion Recommendations — customers.csv (Kaggle)",
        "k": K,
        "customers": n,
        "features": ["age (standardized)", "active_flag", "fashion_news_engaged", "club_active"],
        "age_mean": round(age_mean, 2),
        "age_std": round(age_std, 2),
        "segments": segments,
        "trained_at": date.today().isoformat(),
    }
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    (ARTIFACTS / "segments_kmeans.json").write_text(json.dumps(blob, indent=2), encoding="utf-8")
    print(f"Saved: {ARTIFACTS / 'segments_kmeans.json'}")


if __name__ == "__main__":
    main()
