# SELLA — ML-First Fashion Store

A premium fashion storefront where the **machine learning is real and visible**. SELLA
pairs a warm, editorial storefront with an admin console, and behind both runs a FastAPI
backend serving **eight ML techniques implemented from scratch in NumPy** (no
scikit-learn, no pandas), trained on real fashion datasets.

> **Why from scratch?** This machine's Windows Application Control policy blocks the
> compiled DLLs of pandas, scikit-learn and matplotlib (NumPy is allowed). Every model,
> metric, preprocessing step and chart is therefore built on NumPy + the Python standard
> library. For a fundamentals project that's a feature — nothing is a black box.

---

## What's in the box

| Side | Lives in | What it does |
|---|---|---|
| **Storefront** (customer) | `src/pages`, `src/components` | Home, Shop, Product detail, Size Advisor, **Try Virtually**, Cart |
| **Admin console** | `src/admin` | Sign-in gate → Overview, Forecast, Inventory, Rules |
| **Backend API** | `backend/app` | FastAPI; serves AI size/fit, color-match, recommendations, forecasts, try-on |
| **ML suite** | `ml/` | 8 from-scratch techniques + training scripts + artifacts ([ml/README.md](ml/README.md)) |
| **Docs** | `docs/` | Architecture, datasets, preprocessing, model notes, roadmap |

The storefront and admin console both call the backend. When a trained model is available
the result carries a **live "TRAINED MODEL"** badge; when the backend is down the frontend
falls back to a transparent heuristic (`source: 'heuristic'`) so the UI never breaks.

---

## Tech stack

- **Frontend:** Vite 8 + React 19 + Tailwind CSS 4, `lucide-react` icons, a dependency-free
  hash router and React Context for cart + admin auth.
- **Design:** warm cream/ink palette (`#f4f1ea` / `#1a1714`, green accent `#6c9a7f`),
  Cormorant Garamond (serif display) + DM Sans.
- **Backend:** FastAPI (Python 3, pydantic v2), CORS open to localhost, NumPy-only inference.
- **ML:** NumPy + stdlib only (see the constraint above).

---

## Running it

### 1. Frontend
Prerequisite: Node.js.

```bash
npm install --legacy-peer-deps
npm run dev
```

Dev server runs at **http://localhost:3000**. Visit `#/admin` for the admin console
(demo credentials `admin` / `sella2024`).

### 2. Backend (makes the badges go live)
Prerequisite: the Python venv at `backend/.venv` (NumPy installed).

```bash
backend/.venv/Scripts/python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8001
```

The frontend points at the backend via `.env.local` (`VITE_API_BASE`) with a runtime
`localStorage` override (`sella.apiBase`). Port **8001** is used because 8000 is held by a
stale process on this machine.

### 3. Train / retrain the models
The clothing-fit dataset is already in place:

```bash
backend/.venv/Scripts/python.exe ml/01_logistic_regression/train.py
backend/.venv/Scripts/python.exe ml/03_svm/train.py
backend/.venv/Scripts/python.exe ml/05_knn/train.py
backend/.venv/Scripts/python.exe ml/06_decision_tree/train.py
backend/.venv/Scripts/python.exe ml/07_random_forest/train.py
backend/.venv/Scripts/python.exe ml/08_boosting/train.py
```

Full ML write-up — datasets, methodology, results table, honest findings — is in
**[ml/README.md](ml/README.md)**.

---

## The eight ML techniques

| # | Technique | Role | Dataset | Status |
|---|---|---|---|---|
| 01 | Logistic Regression | Fit classification (softmax) | clothing-fit | ✅ trained |
| 02 | **Linear Regression** | Demand forecasting (weekly units) | **H&M transactions** (Kaggle) | ✅ trained |
| 03 | SVM (linear, hinge, OvR) | Fit classification | clothing-fit | ✅ trained |
| 04 | Gradient Descent | Optimizer for LR / SVM / Boosting | clothing-fit | ✅ implemented |
| 05 | KNN (weighted prototypes) | Fit classification | clothing-fit | ✅ trained |
| 06 | Decision Tree (CART) | Fit classification | clothing-fit | ✅ trained |
| 07 | Random Forest | Fit classification | clothing-fit | ✅ trained |
| 08 | Gradient Boosting (softmax) | Fit classification **(active)** | clothing-fit | ✅ trained |

The **active fit model** is chosen by **macro-F1** (robust on the imbalanced fit target and
not gamed by majority-class prediction) — currently **Gradient Boosting (macro-F1 0.4392)**.
All classifiers use full-balanced training weights, validation-tuned per-class decision
weights, and engineered features (ordinal cup, bust volume, per-size body deviations), which
lifted the best macro-F1 from 0.391 to 0.4392. The admin Overview shows the full head-to-head
comparison.

---

## Datasets (always named — a project requirement)

| Dataset | Task | Source |
|---|---|---|
| **RentTheRunway clothing-fit** | Fit classification (`fit` ∈ small/fit/large) | UCSD McAuley Lab (Kaggle mirror) |
| **H&M transactions** | Demand forecasting (weekly units) | Kaggle H&M Personalized Fashion Recommendations |

- Fit data is in place under `ml/dataset/Clothing Fit Dataset for Size Recommendation/`.
- **Demand is live now** on real H&M transactions (`ml/02_linear_regression/train.py`):
  31.8 M sales streamed into 104 weekly buckets, log-units model, **R² 0.31, MAE 15.0 %** on a time-aware test (0.18 under one-step rolling-origin CV)
  split. The 3.5 GB `transactions_train.csv` lives under
  `ml/dataset/H&M Personalized Fashion Recommendations/`. Download:
  <https://www.kaggle.com/competitions/h-and-m-personalized-fashion-recommendations/data>
- An offline fallback (`ml/02_linear_regression/train_rtr.py`) derives the same series from
  RentTheRunway rental dates when the H&M file is absent — identical card, identical artifact.

Raw data is kept separate from cleaned/processed data. Check each dataset's license/terms
before redistribution or commercial use. See [docs/DATASETS.md](docs/DATASETS.md).

---

## Project structure

```text
mvp/
├── src/
│   ├── pages/        Home, Shop, Product, TryVirtually, Dashboard
│   ├── admin/        AdminLayout, Overview, Forecast, Inventory, Rules, auth
│   ├── components/   Header, Footer, ProductCard, CartDrawer, SizeAdvisorModal, …
│   ├── api/sella.ts  central API client (model | heuristic source on every call)
│   ├── data/         products, rules, catalog
│   └── lib/          router, cart, formatters
├── backend/app/      FastAPI app + services (one per fit model)
├── ml/               8 techniques, training scripts, artifacts, ml/README.md
├── docs/             architecture, datasets, preprocessing, roadmap
├── database/         schema
└── public/           assets
```

---

## Status

- ✅ Storefront + Try Virtually + admin console (sign-in gated) built
- ✅ Real FastAPI backend with graceful heuristic fallback
- ✅ 6 fit classifiers trained from scratch on RentTheRunway; Gradient Boosting active (macro-F1 0.4392)
- ✅ Linear Regression demand model trained & live on H&M transactions (R² 0.31; 0.18 one-step CV); RentTheRunway is the offline fallback

See [docs/IMPLEMENTATION_STATUS.md](docs/IMPLEMENTATION_STATUS.md) and
[docs/ROADMAP.md](docs/ROADMAP.md) for the fuller picture.
