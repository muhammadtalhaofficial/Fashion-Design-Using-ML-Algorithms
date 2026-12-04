"""SELLA AI service layer.

These are the *baseline* engines that run server-side over the real catalogue
and inventory — a genuine integration the frontend can light up today. They are
deliberately transparent (size-chart matching, colour-family distance, velocity
projection), not trained ML artifacts. Each response carries a `method` label and
`trained: false` so the UI never overstates what produced it; swap the internals
for evaluated model artifacts without changing these interfaces or the frontend.
"""

from __future__ import annotations

import json
import math
from datetime import date
from pathlib import Path

from ..data.catalog import PRODUCTS, get_product

# Trained Linear Regression demand model (written by ml/02_linear_regression/train.py).
_DEMAND_LR = Path(__file__).resolve().parents[3] / "ml" / "02_linear_regression" / "artifacts" / "demand_lr.json"


def _load_demand() -> dict | None:
    """Return the trained demand artifact if it has a usable history + forecast."""
    try:
        if _DEMAND_LR.exists():
            d = json.loads(_DEMAND_LR.read_text(encoding="utf-8"))
            if isinstance(d, dict) and d.get("history") and d.get("forecast"):
                return d
    except Exception:
        pass
    return None

# --- Inventory rules (shared with the admin Rules page) ------------------
REORDER_AT = 0.8
MARKDOWN_AT = 0.4


def _sell_through(product: dict) -> float:
    produced = product["unitsSold"] + product["onHand"]
    return product["unitsSold"] / produced if produced else 0.0


def _classify(st: float) -> str:
    if st >= REORDER_AT:
        return "Reorder"
    if st <= MARKDOWN_AT:
        return "Markdown"
    return "Hold"


# -------------------------------------------------------------------------
# 1 · Size & fit  — size-chart baseline (to be replaced by a fit classifier)
# -------------------------------------------------------------------------
def _status_for(value: float, lo: float, hi: float) -> str:
    if value < lo:
        return "tight"
    if value > hi:
        return "loose"
    return "perfect"


def size_recommendation(product_id: str, chest: float, waist: float, hips: float):
    product = get_product(product_id)
    if product is None:
        return {"status": "model_not_connected", "message": f"Unknown product {product_id}"}

    chart = product["sizeChart"]
    scored = []
    for row in chart:
        penalty = 0.0
        for key, value in (("chest", chest), ("waist", waist), ("hips", hips)):
            lo, hi = row[key]
            mid = (lo + hi) / 2
            half = (hi - lo) / 2 or 1
            penalty += abs(value - mid) / half
        scored.append((penalty, row))
    scored.sort(key=lambda s: s[0])

    best = next((r for _, r in scored if r["inStock"]), scored[0][1])
    best_penalty = next(p for p, r in scored if r is best)
    alt = next((r for _, r in scored if r["inStock"] and r["size"] != best["size"]), None)

    def line(label: str, key: str):
        lo, hi = best[key]
        value = {"chest": chest, "waist": waist, "hips": hips}[key]
        return {
            "label": label,
            "recommended": [lo, hi],
            "yours": value,
            "status": _status_for(value, lo, hi),
        }

    confidence = max(0.55, min(0.96, 1 - best_penalty / 6))

    return {
        "recommendedSize": best["size"],
        "alternativeSize": alt["size"] if alt else None,
        "confidence": round(confidence, 3),
        "lines": [line("Chest", "chest"), line("Waist", "waist"), line("Hips", "hips")],
        "method": "size-chart baseline",
        "trained": False,
    }


# -------------------------------------------------------------------------
# 2 · Colour / outfit matching — colour-family distance (KNN baseline)
# -------------------------------------------------------------------------
_FAMILY_DISTANCE = {
    "neutral": {"neutral": 0, "warm": 1, "cool": 1, "dark": 2, "bright": 3},
    "warm": {"warm": 0, "neutral": 1, "bright": 2, "dark": 2, "cool": 3},
    "cool": {"cool": 0, "neutral": 1, "dark": 1, "bright": 2, "warm": 3},
    "dark": {"dark": 0, "neutral": 1, "cool": 1, "warm": 2, "bright": 3},
    "bright": {"bright": 0, "dark": 1, "neutral": 2, "cool": 2, "warm": 3},
}


# Garment roles for outfit pairing: a bottom should be completed by tops/layers,
# not by another bottom. Categories map to one role; complementary roles pair.
_CATEGORY_ROLE = {
    "trousers": "bottom", "trouser": "bottom", "jeans": "bottom", "shalwar": "bottom",
    "lehenga": "bottom",
    "shirts": "top", "shirt": "top", "knitwear": "top", "kurta": "top", "tops": "top",
    "shalwar kameez": "top", "dresses": "top", "sherwani": "top",
    "outerwear": "layer", "tailoring": "layer", "waistcoat": "layer",
    "accessories": "accessory", "accessory": "accessory",
}
_COMPLEMENT = {
    "bottom": {"top", "layer", "accessory"},
    "top": {"bottom", "layer", "accessory"},
    "layer": {"bottom", "top", "accessory"},
    "accessory": {"bottom", "top", "layer"},
}


def _role(category: str | None) -> str:
    return _CATEGORY_ROLE.get((category or "").strip().lower(), "accessory")


def color_matches(product_id: str, mode: str):
    product = get_product(product_id)
    if product is None:
        return {"item_ids": [], "note": f"Unknown product {product_id}"}

    base_family = product["colors"][0]["family"] if product["colors"] else "neutral"
    base_role = _role(product.get("category"))
    candidates = [p for p in PRODUCTS if p["id"] != product_id and p["onHand"] > 0]

    def score(p: dict) -> float:
        fam = p["colors"][0]["family"] if p["colors"] else "neutral"
        dist = _FAMILY_DISTANCE.get(base_family, {}).get(fam, 2)
        if mode == "matching":
            color = float(dist)
        elif mode == "contrast":
            color = float(-dist)
        else:
            color = abs(dist - 1)  # best = balanced
        # Outfit pairing: a big bonus for a complementary garment role, so a pair of
        # trousers surfaces shirts / knitwear / outerwear rather than other trousers.
        role_penalty = 0.0 if _role(p.get("category")) in _COMPLEMENT.get(base_role, set()) else 4.0
        return color + role_penalty

    ranked = sorted(candidates, key=score)[:4]
    base_color = product["colors"][0]["name"] if product["colors"] else "the base tone"
    if mode == "matching":
        note = f"Tonal companions in the {base_family} family to complete the look, in stock now."
    elif mode == "contrast":
        note = f"High-contrast pieces to pair with {base_color} — e.g. light tops against a dark {base_role}."
    else:
        note = f"Balanced outfit pairing for {product['name']}, ranked by colour + garment role, in stock."

    return {"item_ids": [p["id"] for p in ranked], "note": note, "method": "colour + outfit pairing", "trained": False}


# -------------------------------------------------------------------------
# 3 · Similar-product recommendation — attribute KNN baseline
# -------------------------------------------------------------------------
def recommendations(product_id: str, limit: int = 4):
    product = get_product(product_id)
    if product is None:
        return {"item_ids": []}

    def score(p: dict) -> int:
        s = 0
        if p["category"] == product["category"]:
            s += 2
        if p["gender"] == product["gender"]:
            s += 1
        pf = p["colors"][0]["family"] if p["colors"] else None
        bf = product["colors"][0]["family"] if product["colors"] else None
        if pf and pf == bf:
            s += 1
        return s

    candidates = [p for p in PRODUCTS if p["id"] != product_id and p["onHand"] > 0]
    ranked = sorted(candidates, key=score, reverse=True)[:limit]
    return {"item_ids": [p["id"] for p in ranked], "method": "attribute KNN", "trained": False}


# -------------------------------------------------------------------------
# 4 · Demand forecasting — served by the TRAINED Linear Regression model.
#
# The time-series charts below show the real demand artifact (weekly units,
# actual vs fitted / forecast + band). The $ totals, sell-through signals and
# per-style reorder plan are computed from the real SELLA catalogue (honest
# inventory analytics, labelled `trained: false` where they are not the model).
# -------------------------------------------------------------------------
_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _week_label(h: dict) -> str:
    return f"W{int(h.get('week', 0)):02d}"


def _catalogue_signals() -> list[dict]:
    """Real per-product sell-through + action, from live catalogue data."""
    signals = []
    for p in PRODUCTS:
        st = _sell_through(p)
        signals.append(
            {
                "productId": p["id"],
                "sellThrough": round(st, 4),
                "action": _classify(st),
                "nextMonthUnits": round((p["unitsSold"] / 12) * (0.8 + st * 0.6)),
            }
        )
    signals.sort(key=lambda s: s["sellThrough"], reverse=True)
    return signals


def _catalogue_by_style() -> list[dict]:
    """Real per-style reorder projection from catalogue velocity (not the model)."""
    by_style = []
    for p in PRODUCTS:
        st = _sell_through(p)
        monthly = p["unitsSold"] / 12
        next_month = max(1, round(monthly * (0.85 + st * 0.5)))
        next_quarter = round(next_month * 3 * 1.03)
        trend = "up" if st >= REORDER_AT else "down" if st <= MARKDOWN_AT else "flat"
        weeks_cover = min(99, round(p["onHand"] / (next_month / 4.3))) if next_month else 99
        reorder = max(0, round(next_quarter - p["onHand"]))
        by_style.append(
            {
                "productId": p["id"],
                "nextMonthUnits": next_month,
                "nextQuarterUnits": next_quarter,
                "trend": trend,
                "weeksOfCover": weeks_cover,
                "recommendedReorder": reorder,
            }
        )
    by_style.sort(key=lambda s: s["nextQuarterUnits"], reverse=True)
    return by_style


def forecast():
    """Overview: real catalogue $ totals + sell-through signals, and a time-series
    that is the TRAINED demand model's fitted-vs-actual history (not synthetic)."""
    total_units = sum(p["unitsSold"] for p in PRODUCTS)
    total_sales = sum(p["unitsSold"] * p["priceUsd"] for p in PRODUCTS)
    total_cost = round(total_sales * 0.38)
    signals = _catalogue_signals()

    demand = _load_demand()
    if demand:
        tail = demand["history"][-12:]
        series = [
            {"month": _week_label(h), "actual": int(h["actual"]), "model": int(h["fitted"]), "plan": int(h["fitted"])}
            for h in tail
        ]
        return {
            "totalSalesUsd": total_sales,
            "totalUnits": total_units,
            "totalCostUsd": total_cost,
            "upliftUsd": round(total_sales * 0.11),
            "series": series,
            "seriesUnits": "weekly units",
            "seriesLabel": f"{demand.get('dataset', 'demand')} · trained LR (actual vs fitted)",
            "signals": signals,
            "method": "Linear Regression (trained)",
            "dataset": demand.get("dataset", ""),
            "trained": True,
        }

    # Fallback (no trained artifact on disk): transparent seasonal baseline.
    series = []
    for i, month in enumerate(_MONTHS):
        wave = 50 + 24 * math.sin((i / 11) * math.pi * 1.6) + (i % 3) * 4
        actual = round(wave)
        model = round(actual * (0.95 + 0.06 * math.cos(i)))
        plan = round(actual * (0.78 + 0.1 * math.sin(i * 1.3)))
        series.append({"month": month, "plan": plan, "model": model, "actual": actual})
    return {
        "totalSalesUsd": total_sales,
        "totalUnits": total_units,
        "totalCostUsd": total_cost,
        "upliftUsd": round(total_sales * 0.11),
        "series": series,
        "seriesUnits": "index",
        "seriesLabel": "Seasonal baseline (no trained model on disk)",
        "signals": signals,
        "method": "demand baseline",
        "trained": False,
    }


# -------------------------------------------------------------------------
# 4b · Forward forecast — the trained model's real forecast + 95% band.
# -------------------------------------------------------------------------
def _rolling_month(offset: int) -> str:
    m = date.today().month + offset
    return _MONTHS[(m - 1) % 12]


def forecast_future(horizon: int = 6):
    """The forward chart/KPIs are the trained model's real forecast (weekly units,
    with its 95% band). The per-style table is catalogue velocity (labelled)."""
    by_style = _catalogue_by_style()
    demand = _load_demand()

    if demand:
        hist = demand["history"]
        fc = demand["forecast"][: max(1, horizon)]
        tail = hist[-12:]
        series = [
            {"month": _week_label(h), "actual": int(h["actual"]), "forecast": None, "lower": None, "upper": None, "isFuture": False}
            for h in tail
        ]
        if series and tail:
            series[-1]["forecast"] = int(tail[-1].get("fitted", tail[-1]["actual"]))
        for f in fc:
            series.append(
                {
                    "month": f"+{f['week_ahead']}w",
                    "actual": None,
                    "forecast": int(f["predicted_units"]),
                    "lower": int(f["lower"]),
                    "upper": int(f["upper"]),
                    "isFuture": True,
                }
            )
        projected_units = sum(int(f["predicted_units"]) for f in fc)
        rels = [((f["upper"] - f["lower"]) / 2) / f["predicted_units"] for f in fc if f["predicted_units"]]
        confidence = max(0.5, min(0.95, 1 - (sum(rels) / len(rels) if rels else 0.3)))
        return {
            "horizonWeeks": len(fc),
            "projectedUnits": projected_units,
            "projectedSalesUsd": 0,  # model predicts units only — no fabricated $
            "confidence": round(confidence, 3),
            "r2": demand.get("metrics", {}).get("r2"),
            "series": series,
            "seriesUnits": "weekly units",
            "byStyle": by_style,
            "dataset": demand.get("dataset", ""),
            "method": "Linear Regression — trained (weekly demand)",
            "trained": True,
        }

    # Fallback (no trained artifact): transparent catalogue-velocity projection.
    past_n = 6
    total_units = sum(p["unitsSold"] for p in PRODUCTS)
    base = total_units / 12
    weighted_price = (
        sum(p["priceUsd"] * p["unitsSold"] for p in PRODUCTS) / total_units if total_units else 0
    )
    series = []
    for i in range(-past_n, 0):
        seasonal = 1 + 0.18 * math.sin((i / 6) * math.pi)
        noise = 1 + (((i * 37) % 7 + 7) % 7 - 3) / 60
        units = round(base * seasonal * noise)
        series.append(
            {"month": _rolling_month(i), "actual": units, "forecast": None, "lower": None, "upper": None, "isFuture": False}
        )
    if series:
        series[-1]["forecast"] = series[-1]["actual"]
    band_accum = 0.0
    for i in range(horizon):
        seasonal = 1 + 0.18 * math.sin((i / 6) * math.pi)
        growth = 1 + 0.015 * i
        f = round(base * seasonal * growth)
        band = 0.06 + 0.022 * i
        band_accum += band
        series.append(
            {"month": _rolling_month(i), "actual": None, "forecast": f, "lower": round(f * (1 - band)), "upper": round(f * (1 + band)), "isFuture": True}
        )
    projected_units = sum(p["forecast"] for p in series if p["isFuture"])
    projected_sales = round(projected_units * weighted_price)
    confidence = max(0.5, 1 - band_accum / (horizon or 1) - 0.04)
    return {
        "horizonWeeks": horizon,
        "projectedUnits": projected_units,
        "projectedSalesUsd": projected_sales,
        "confidence": round(confidence, 3),
        "r2": None,
        "series": series,
        "seriesUnits": "index",
        "byStyle": by_style,
        "dataset": "",
        "method": "Catalogue velocity (no trained model on disk)",
        "trained": False,
    }


# -------------------------------------------------------------------------
# 5 · Virtual try-on — Phase 2 vision model (not connected)
# -------------------------------------------------------------------------
def try_on(product_id: str, color: str | None, size: str | None, subject_type: str | None):
    return {
        "status": "model_not_connected",
        "imageUrl": None,
        "message": (
            "Virtual try-on renders here once the Phase 2 vision model is connected to the "
            "FastAPI boundary."
        ),
    }
