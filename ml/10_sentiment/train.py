"""Feedback sentiment — from-scratch Multinomial Naive Bayes (numpy + stdlib only).

Trains on RentTheRunway review text (the `review_text` + `rating` fields we exclude
from the fit classifier to prevent leakage, but which are perfect for sentiment).
Labels: rating >= 8 -> positive, == 6 -> neutral, <= 4 -> negative.

Also extracts the "top issues" customers raise, by bucketing the words that are
most over-represented in negative reviews into themes (sizing, quality, fit, ...).

Run:
  backend/.venv/Scripts/python.exe ml/10_sentiment/train.py
"""

from __future__ import annotations

import json
import math
import os
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
os.chdir(ROOT)
sys.path.insert(0, str(ROOT / "ml"))

import numpy as np

from common.fit_data import load_raw

ARTIFACTS = ROOT / "ml" / "10_sentiment" / "artifacts"
CLASSES = ["negative", "neutral", "positive"]
VOCAB_SIZE = 4000
SEED = 42

STOPWORDS = set(
    "a an the and or but if then this that these those i you he she it we they me my your his her its our their "
    "is are was were be been being am do does did have has had will would can could should may might must of to in on "
    "for with at by from as into about over after before out up down off not no so than too very just also really "
    "them there here when where which who what how all any some more most other such only own same each few".split()
)

# Issue themes: a negative review that contains any keyword counts toward the theme.
ISSUE_THEMES = {
    "Sizing": ["small", "big", "tight", "loose", "large", "snug", "size", "sizing", "narrow", "wide"],
    "Length": ["short", "long", "length", "cropped", "petite"],
    "Quality / material": ["cheap", "quality", "material", "fabric", "thin", "flimsy", "poorly", "fell"],
    "Fit / shape": ["fit", "shape", "baggy", "boxy", "unflattering", "weird"],
    "Comfort": ["uncomfortable", "itchy", "scratchy", "stiff", "hot"],
    "Damage / defect": ["ripped", "torn", "stain", "broken", "zipper", "hole", "damaged", "defective"],
}

_TOK = re.compile(r"[a-z']+")


def tokenize(text: str) -> list[str]:
    return [t for t in _TOK.findall(text.lower()) if len(t) > 2 and t not in STOPWORDS]


def label_for(rating) -> str | None:
    try:
        r = float(rating)
    except (TypeError, ValueError):
        return None
    if r >= 8:
        return "positive"
    if r <= 4:
        return "negative"
    if r == 6:
        return "neutral"
    return None


def main():
    print("Loading RentTheRunway reviews...")
    raw = load_raw()
    docs, labels = [], []
    for r in raw:
        lab = label_for(r.get("rating"))
        txt = r.get("review_text") or ""
        if lab and txt:
            docs.append(txt)
            labels.append(lab)
    n = len(docs)
    print(f"{n:,} labelled reviews")

    # Vocabulary: most frequent tokens overall.
    df = Counter()
    toks_all = []
    for d in docs:
        toks = tokenize(d)
        toks_all.append(toks)
        df.update(set(toks))
    vocab = [w for w, _ in df.most_common(VOCAB_SIZE)]
    vindex = {w: i for i, w in enumerate(vocab)}
    V = len(vocab)

    # Train/test split (stratified-ish by shuffle + 80/20).
    rng = np.random.default_rng(SEED)
    order = rng.permutation(n)
    split = int(n * 0.8)
    tr_idx, te_idx = order[:split], order[split:]

    # Multinomial NB: class priors + per-word counts with Laplace smoothing.
    k = len(CLASSES)
    cidx = {c: i for i, c in enumerate(CLASSES)}
    class_count = np.zeros(k)
    word_count = np.zeros((k, V))
    for i in tr_idx:
        c = cidx[labels[i]]
        class_count[c] += 1
        for t in toks_all[i]:
            j = vindex.get(t)
            if j is not None:
                word_count[c, j] += 1
    log_prior = np.log(class_count / class_count.sum())
    # Laplace smoothing
    totals = word_count.sum(axis=1, keepdims=True) + V
    log_like = np.log((word_count + 1.0) / totals)  # shape (k, V)

    def predict(toks: list[str]) -> int:
        score = log_prior.copy()
        for t in toks:
            j = vindex.get(t)
            if j is not None:
                score += log_like[:, j]
        return int(score.argmax())

    # Evaluate on test.
    correct = 0
    cm = np.zeros((k, k), dtype=int)
    for i in te_idx:
        p = predict(toks_all[i])
        t = cidx[labels[i]]
        cm[t, p] += 1
        correct += p == t
    acc = correct / len(te_idx)
    # macro-F1
    f1s = []
    for c in range(k):
        tp = cm[c, c]
        prec = tp / cm[:, c].sum() if cm[:, c].sum() else 0.0
        rec = tp / cm[c].sum() if cm[c].sum() else 0.0
        f1s.append(2 * prec * rec / (prec + rec) if (prec + rec) else 0.0)
    macro_f1 = float(np.mean(f1s))

    # Sentiment distribution over ALL labelled reviews.
    dist = Counter(labels)
    dist_pct = {c: round(dist[c] / n * 100, 1) for c in CLASSES}

    # Top issues: themes present in NEGATIVE reviews.
    neg_toks = [toks_all[i] for i in range(n) if labels[i] == "negative"]
    n_neg = len(neg_toks)
    theme_counts = {}
    for theme, kws in ISSUE_THEMES.items():
        kset = set(kws)
        c = sum(1 for toks in neg_toks if kset & set(toks))
        theme_counts[theme] = c
    top_issues = [
        {"theme": t, "reviews": c, "pct_of_negative": round(c / n_neg * 100, 1) if n_neg else 0.0}
        for t, c in sorted(theme_counts.items(), key=lambda kv: kv[1], reverse=True)
    ]

    # Most distinctive negative words (highest neg-vs-positive log-likelihood ratio).
    ratio = log_like[cidx["negative"]] - log_like[cidx["positive"]]
    top_neg_words = [vocab[j] for j in np.argsort(ratio)[::-1][:15]]

    print(f"\nTest accuracy {acc:.3f} · macro-F1 {macro_f1:.3f}")
    print("distribution:", dist_pct)
    print("top issues:", [(t['theme'], t['reviews']) for t in top_issues])

    blob = {
        "model": "multinomial_naive_bayes",
        "task": "review sentiment (negative / neutral / positive)",
        "dataset": "RentTheRunway reviews (UCSD McAuley / Misra et al. 2018)",
        "reviews": n,
        "classes": CLASSES,
        "metrics": {"accuracy": round(acc, 4), "macro_f1": round(macro_f1, 4)},
        "confusion_matrix": cm.tolist(),
        "sentiment_distribution": dist_pct,
        "sentiment_counts": {c: int(dist[c]) for c in CLASSES},
        "top_issues": top_issues,
        "top_negative_words": top_neg_words,
        "negative_reviews": n_neg,
        "note": "Resolution status (solved / unsolved) is NOT in the dataset — needs a support-ticket source.",
        "trained_at": date.today().isoformat(),
        # Compact model for serving (round to keep the file small).
        "vocab": vocab,
        "log_prior": [round(float(x), 5) for x in log_prior],
        "log_like": np.round(log_like, 4).tolist(),
    }
    ARTIFACTS.mkdir(parents=True, exist_ok=True)
    (ARTIFACTS / "sentiment_nb.json").write_text(json.dumps(blob), encoding="utf-8")
    print(f"Saved: {ARTIFACTS / 'sentiment_nb.json'}")


if __name__ == "__main__":
    main()
