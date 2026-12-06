"""Admin analytics served from the trained artifacts (NumPy + stdlib only).

Sentiment  -> ml/10_sentiment/artifacts/sentiment_nb.json (Multinomial NB)
Segments   -> ml/11_segments/artifacts/segments_kmeans.json (K-Means)
Sales      -> ml/12_sales/artifacts/sales.json (aggregation)

Each endpoint degrades gracefully (status: unavailable) until its artifact exists.
"""

from __future__ import annotations

import json
import math
import re
from functools import lru_cache
from pathlib import Path

_ML = Path(__file__).resolve().parents[3] / "ml"
_SENTIMENT = _ML / "10_sentiment" / "artifacts" / "sentiment_nb.json"
_SEGMENTS = _ML / "11_segments" / "artifacts" / "segments_kmeans.json"
_SALES = _ML / "12_sales" / "artifacts" / "sales.json"
_GEOGRAPHY = _ML / "13_geography" / "artifacts" / "geography.json"

_TOK = re.compile(r"[a-z']+")


def _load(path: Path):
    try:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        pass
    return None


def sentiment_summary():
    """Sentiment distribution, metrics and top issues — WITHOUT the heavy model."""
    d = _load(_SENTIMENT)
    if not d:
        return {"status": "unavailable"}
    return {
        "status": "ok",
        "model": d.get("model"),
        "dataset": d.get("dataset"),
        "reviews": d.get("reviews"),
        "metrics": d.get("metrics"),
        "distribution": d.get("sentiment_distribution"),
        "counts": d.get("sentiment_counts"),
        "top_issues": d.get("top_issues"),
        "top_negative_words": d.get("top_negative_words"),
        "negative_reviews": d.get("negative_reviews"),
        "note": d.get("note"),
        "trained": True,
    }


@lru_cache(maxsize=1)
def _sentiment_model():
    d = _load(_SENTIMENT)
    if not d or "vocab" not in d:
        return None
    vindex = {w: i for i, w in enumerate(d["vocab"])}
    return {
        "classes": d["classes"],
        "vindex": vindex,
        "log_prior": d["log_prior"],
        "log_like": d["log_like"],  # list[class][word]
    }


def predict_sentiment(text: str):
    m = _sentiment_model()
    if not m:
        return {"status": "unavailable"}
    k = len(m["classes"])
    # Balanced prior for the interactive classifier: reviews are ~92% positive, so
    # the true prior drowns out short inputs. Judging on word evidence alone makes
    # the "try it" tool content-driven (the summary metrics still use the real model).
    score = [0.0] * k
    for t in _TOK.findall((text or "").lower()):
        j = m["vindex"].get(t)
        if j is None:
            continue
        for c in range(k):
            score[c] += m["log_like"][c][j]
    # softmax over the log-scores for display probabilities
    mx = max(score)
    exps = [math.exp(s - mx) for s in score]
    tot = sum(exps) or 1.0
    probs = {m["classes"][c]: round(exps[c] / tot, 4) for c in range(k)}
    label = m["classes"][max(range(k), key=lambda c: score[c])]
    return {"status": "ok", "label": label, "probabilities": probs, "trained": True}


def segments():
    d = _load(_SEGMENTS)
    if not d:
        return {"status": "unavailable"}
    d["status"] = "ok"
    d["trained"] = True
    return d


def sales():
    d = _load(_SALES)
    if not d:
        return {"status": "unavailable"}
    d["status"] = "ok"
    return d


def geography():
    d = _load(_GEOGRAPHY)
    if not d:
        return {"status": "unavailable"}
    d["status"] = "ok"
    return d
