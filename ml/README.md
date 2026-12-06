# SELLA — Machine Learning Suite

This directory contains the eight required ML techniques, each **implemented from
scratch in NumPy**, trained and evaluated on real fashion datasets, and served to
the storefront/admin through the FastAPI backend.

> **Why from scratch?** This machine's Windows Application Control policy blocks
> the compiled DLLs of pandas, scikit-learn and matplotlib (NumPy is allowed). So
> every model, metric, preprocessing step and chart here is built on NumPy + the
> Python standard library. For a fundamentals-focused project this is a feature,
> not a workaround — nothing is a black box.

---

## 1. Datasets

| Dataset | Task | Rows | Target | Source |
|---|---|---|---|---|
| **RentTheRunway clothing-fit** | Fit classification | 192,544 → **179,247** (cleaned) | `fit` ∈ {small, fit, large} | UCSD McAuley Lab / Misra et al. 2018 (Kaggle mirror) |
| **H&M transactions** | Demand forecasting | ~31M transactions → weekly series | weekly units (continuous) | Kaggle H&M Personalized Fashion Recommendations |

- Fit file: `ml/dataset/Clothing Fit Dataset for Size Recommendation/renttherunway_final_data.json/…`
- Demand file (to download): `ml/datasets/raw/transactions_train.csv`

**One dataset, many algorithms — by design.** Five classifiers share the *same*
clothing-fit data, split and features so the head-to-head comparison is valid:
only the algorithm changes. Different *tasks* use different datasets (fit →
RentTheRunway; demand → H&M), per `docs/DATASETS.md`.

---

## 2. Clothing-fit data — EDA, cleaning, features

- **Target distribution (imbalanced):** fit 142,058 (74%) · small 25,779 (13%) · large 24,707 (13%).
- **Cleaning** ([`common/fit_data.py`](common/fit_data.py)): parse messy strings
  (`"137lbs"`, `"5' 8\""`, `"34d"`), bound implausible values → NaN (not row deletion),
  drop exact duplicates and rows with no label (192,544 → 179,247).
- **Features (75 after encoding):**
  - Numeric: `weight_lbs`, `height_in`, `bmi`, `age`, `size`, `bust_band`, plus
    **interaction terms** `size²`, `size×weight`, `size×bmi`, `size×bust` (fit is
    driven by body/size *mismatch*, which linear models only see through products).
  - **Bust from ordinal cup:** `cup_num` (A=1…J=10), `bust_vol` = band × cup, `size×cup`.
  - **Per-size deviation features** `dev_weight`, `dev_bmi`, `dev_bust_band`, `dev_cup`:
    how far a body is from the *typical* body for the size it chose, using **train-only**
    per-size means (stored in each artifact as `size_stats` and recomputed identically at
    inference). A direct, leakage-safe encoding of body/size mismatch.
  - Categorical (one-hot, top-25): `body_type`, `category`, `rented_for`, `bust_cup`.
- **Leakage prevention:** `rating`, `review_text`/`review_summary`, `review_date`
  and `user_id`/`item_id` are **excluded** — the model decides fit from attributes
  available *at recommend time* only. Preprocessing (impute/scale/encode) is fit on
  the **training split only**.

---

## 3. Methodology (shared by all fit classifiers)

- **Split:** stratified 70 / 15 / 15 (train / val / test), `seed = 42`.
- **Class imbalance — two levers:**
  1. **Full inverse-frequency (`balanced`) sample weights** during training, so the
     minority *small* / *large* classes count as much as the majority *fit*.
  2. **Validation-tuned per-class decision weights.** After training, we grid-search a
     per-class multiplier `w` on the **validation split** to maximise macro-F1, and
     predict `argmax(proba · w)`. It is selected on validation and applied unchanged to
     test, so the lift is a real generalisation gain, not test-set fitting. At inference
     the backend multiplies the calibrated probabilities by `w` and renormalises, so the
     displayed probabilities stay consistent with the predicted label.
- **Metric for "active" model:** **macro-F1**. It is the robust, task-relevant measure
  for imbalanced multiclass and — unlike accuracy or cross-entropy — it is **not gamed by
  a model that just predicts the majority class** (see the SVM below).
- **Effect:** this recipe plus the engineered features (§5) lifted every model's macro-F1
  (the best went from **0.391 to 0.4392**), by trading away the "always predict *fit*"
  accuracy the majority baseline relies on in exchange for actually catching misfits.

---

## 4. The eight techniques

| # | Technique | Role in SELLA | Dataset | Status |
|---|---|---|---|---|
| 01 | Logistic Regression | Fit classification (softmax) | clothing-fit | ✅ trained |
| 02 | **Linear Regression** | Demand forecasting (weekly units) | **H&M transactions** (Kaggle) | ✅ trained |
| 03 | SVM (linear, hinge, OvR) | Fit classification | clothing-fit | ✅ trained |
| 04 | Gradient Descent | Optimizer for 01 (and SVM subgradient, GB) | clothing-fit | ✅ implemented |
| 05 | KNN (weighted, prototypes) | Fit classification | clothing-fit | ✅ trained |
| 06 | Decision Tree (CART) | Fit classification | clothing-fit | ✅ trained |
| 07 | Random Forest | Fit classification | clothing-fit | ✅ trained |
| 08 | Gradient Boosting (softmax) | Fit classification **(active model)** | clothing-fit | ✅ trained |

All classification models are in [`common/np_ml.py`](common/np_ml.py); each has a
`train.py` under its numbered folder that saves artifacts + a running comparison.

---

## 5. Fit-classifier results (test set · 26,886 rentals)

All models use `balanced` training weights + validation-tuned decision weights (§3).

75 features (incl. ordinal cup, bust volume, per-size deviations — §2), `balanced`
training weights, validation-tuned decision weights (§3).

| Model | Accuracy | Balanced acc | Macro-F1 | Weighted-F1 | Cross-entropy |
|---|---|---|---|---|---|
| Majority baseline | **0.727** | 0.333 | 0.280 | — | — |
| Logistic Regression | 0.620 | 0.426 | 0.425 | 0.619 | 1.078 |
| SVM | 0.600 | 0.398 | 0.399 | 0.602 | 1.098 |
| KNN | 0.594 | 0.397 | 0.395 | 0.597 | **0.963** |
| Decision Tree | 0.620 | 0.423 | 0.423 | 0.618 | 1.068 |
| Random Forest | 0.587 | **0.446** | 0.432 | 0.602 | 1.043 |
| **Gradient Boosting (active)** | 0.613 | 0.445 | **0.4392** | **0.619** | 1.049 |

### Honest findings
- **Fit prediction from coarse body data is genuinely hard and imbalanced**, but the
  balanced-training + validation-tuned-decision recipe plus the engineered features makes
  every model *useful*: on macro-F1 — the metric that rewards catching misfits — all six
  now score **0.40–0.44**, well above the 0.28 majority baseline, up from a prior best of
  0.39.
- **The accuracy ↔ macro-F1 trade-off is explicit and intended.** The majority baseline
  "wins" raw accuracy (0.727) only by predicting *fit* for everyone — useless to a
  shopper. Our models deliberately give up some accuracy (to ~0.59–0.62) to raise
  minority recall; that is the whole point of optimising macro-F1 on an imbalanced target.
- **Gradient Boosting leads** macro-F1 (0.4392) and is the active model; **Random Forest**
  leads balanced accuracy (0.446) and is a close second on macro-F1 (0.432).
- **The SVM is no longer a cautionary collapse.** Originally it posted high accuracy with a
  near-zero macro-F1 (0.296) by predicting "fits" for everyone; with balanced weights,
  tuned decision thresholds and the richer features its macro-F1 rises to 0.399 — the
  weakest of the six, consistent with a purely linear boundary, but no longer degenerate.

### Feature-engineering study (what we added, and the ceiling)
We tested candidate feature families — selecting each on the validation split and measuring
on test — then wired in the ones that help: an **ordinal bust-cup** + **bust volume**
(band × cup) + `size×cup`, and **per-size deviation features** (how far a body is from the
typical body for the size it chose). All are leakage-safe (train-only `size_stats`, mirrored
identically in the backend).

| Feature set | DT | RF | GB (active) |
|---|---|---|---|
| base (68 dims) | 0.420 | 0.431 | 0.4345 |
| **+ cup + bust volume + per-size deviations (75 dims, deployed)** | 0.423 | 0.432 | **0.4392** |

The lift is **real but small (+0.0047 on the active model)** — a reminder that we are near
the **data ceiling**: four algorithm families cluster at ~0.43 because the residual error is
largely *irreducible with body attributes alone*. Real fit also depends on each garment's
cut, fabric stretch and brand sizing, and on personal fit preference — none recorded here.
The honest next lever is **more informative data** (garment-level attributes), not yet more
body-derived features.

---

## 6. Demand forecasting — Linear Regression (model 02)

This technique runs **live today on real H&M transactions**.
[`02_linear_regression/train.py`](02_linear_regression/train.py) streams the 3.5 GB
`transactions_train.csv` (stdlib `csv`, no pandas), aggregates **31,788,324 sales**
into **104 weekly units** buckets (2018-W39 → 2020-W38), and fits a **trend +
yearly-seasonality** linear model by closed-form ridge least squares, validated
**time-aware** (earlier 80% train, later 20% test — no leakage). The two sin/cos
harmonics capture the seasonal shape; the trend is linear in the parameters.

### Results (test · last 21 weeks)

| Metric | Value |
|---|---|
| R² (test) | **0.3089** |
| MAE | **47,140 units (±15.0%)** |
| RMSE | 66,602 units |
| Horizon | 12-week forecast + multiplicative 95% band |

Units are modelled on the **log scale** (demand is positive and right-skewed, so variance grows
with the level); predictions are exponentiated back to units and the band is multiplicative.

**Honest reading:** real retail sales are far less noisy than rental events, so the
H&M model explains **~31% of weekly variance** — a genuine signal, not just the mean —
while still tracking the level to within ~15%, with no future leakage.

**Run / retrain:**

```bash
backend/.venv/Scripts/python.exe ml/02_linear_regression/train.py
```

It finds `transactions_train.csv` under
`ml/dataset/H&M Personalized Fashion Recommendations/` (or `ml/datasets/raw/`),
caches the weekly series to `ml/datasets/cleaned/hm_demand_weekly.csv`, and writes
`02_linear_regression/artifacts/demand_lr.json`. The admin → Forecast page serves
that artifact as the **"Trained demand model · Linear Regression"** card (R², MAE %,
trend, forecast chart), labelled with the dataset it was actually trained on.

### Offline fallback — RentTheRunway

[`02_linear_regression/train_rtr.py`](02_linear_regression/train_rtr.py) derives the
same weekly series from RentTheRunway rental dates (each rental's `review_date` is a
genuine interaction timestamp) when the H&M download is absent — identical artifact
shape, identical card. Because RentTheRunway volume is an **S-curve** (near-zero
cold-start → steep growth → plateau), that variant models the **mature 2015+ regime**
with a **cubic** trend basis (a plain line extrapolates past the saturation bend to a
*negative* R²); on its noisier rental series it reaches R² 0.038 / MAE 16.6%.

---

## 6b. Cross-validation (rigor beyond a single split)

[`09_cross_validation/cross_validate.py`](09_cross_validation/cross_validate.py) re-evaluates every
technique beyond the one 70/15/15 split: **stratified 5-fold CV** for the six classifiers
(leakage-safe — preprocessor, per-size stats and decision weights refit per fold) and
**one-step-ahead rolling-origin time-series CV** for the H&M demand model. See
[`09_cross_validation/results.html`](09_cross_validation/results.html) for the full page.

| Model | Macro-F1 (5-fold CV) | Single-split |
|---|---|---|
| **Gradient Boosting (active)** | **0.4400 ± 0.0035** | 0.4392 |
| Random Forest | 0.4328 ± 0.0034 | 0.432 |
| Logistic Regression | 0.4224 ± 0.0049 | 0.425 |
| Decision Tree | 0.4221 ± 0.0055 | 0.423 |
| SVM | 0.4038 ± 0.0083 | 0.399 |
| KNN | 0.3941 ± 0.0042 | 0.395 |

**CV confirms the single-split story** — every mean is within ±0.01 of its hold-out value with tiny
variance, so Gradient Boosting's win is real and stable, not a lucky split.

**Demand — measured the right way.** An earlier run tested 10–12-week blocks by extrapolating a
linear trend across the 2020 regime shift, which drove R² negative (mean −0.23) — the wrong protocol
for a forecaster refit each week. Under **one-step-ahead rolling-origin CV** on the log scale (predict
next week, roll forward over all 52 later origins) the model reaches **R² 0.18 overall** (MAE 16.1%),
rising from negative in the data-starved 2019 origins to +0.21 on recent weeks. The log transform also
lifts the single-split R² to 0.31. A longer-horizon forecaster would still need exogenous signals
(promotions, calendar, stock), not just the past curve.

## 7. Running the models

```bash
# Fit classifiers (RentTheRunway already in place)
backend/.venv/Scripts/python.exe ml/01_logistic_regression/train.py
backend/.venv/Scripts/python.exe ml/03_svm/train.py
backend/.venv/Scripts/python.exe ml/05_knn/train.py
backend/.venv/Scripts/python.exe ml/06_decision_tree/train.py
backend/.venv/Scripts/python.exe ml/07_random_forest/train.py
backend/.venv/Scripts/python.exe ml/08_boosting/train.py

# Demand forecasting (H&M transactions_train.csv)
backend/.venv/Scripts/python.exe ml/02_linear_regression/train.py
```

Each writes to its `artifacts/` folder: the model (`*.json` / `.npz`), a
`metadata`/metrics block, a `confusion_matrix.svg`, and a cumulative
`comparison.json` + `comparison.svg` (the later scripts read earlier models'
metrics to build the full head-to-head).

---

## 8. Backend integration

The FastAPI backend (`../backend/app`) loads these artifacts with NumPy only and serves:

| Endpoint | What it serves |
|---|---|
| `POST /api/ai/fit-predict` | The **active** fit model's P(small / fit / large) |
| `GET /api/ai/fit-model-status` | Which models are trained + which is active |
| `GET /api/ai/model-comparison` | The full head-to-head metrics (admin card) |
| `GET /api/ai/demand-model` | The trained Linear Regression demand forecast |

The storefront **Size Advisor** shows the active model's prediction with a
*"TRAINED MODEL"* badge; the **admin → Overview** shows the model-comparison table;
the **admin → Forecast** shows the demand model. Every result is honestly labelled
(`trained: true`, model name, accuracy, and *"a baseline estimate, not a fit
guarantee"*).

---

*Models implemented from scratch (NumPy + stdlib). Datasets: RentTheRunway
clothing-fit (fit) and H&M transactions (demand). Check each dataset's license /
competition terms before redistribution or commercial use.*
