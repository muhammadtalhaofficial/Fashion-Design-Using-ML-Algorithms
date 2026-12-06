# Implementation Status

The ML MVP is complete: all eight techniques are implemented from scratch, trained on named
datasets, saved as artifacts, served by FastAPI, and connected to the frontend.

## Built and working

### Frontend
- SELLA storefront: Home, Shop, Product detail, Try Virtually, and a cart (Vite + React 19 + Tailwind 4).
- Admin console (sign-in gated): Overview, Forecast, Inventory, Rules.
- AI Size Advisor shows the trained fit model's P(small / fit / large) with a "trained model" badge.
- Admin Overview shows the six-model fit comparison; Forecast shows the trained demand model.
- Every AI result is tagged `source: model` or `source: heuristic` so the UI never overstates what produced it.

### Backend
- FastAPI boundary (`backend/app`, port 8001), NumPy-only inference.
- Real inference: `/api/ai/fit-predict` (active fit model), `/api/ai/model-comparison`,
  `/api/ai/fit-model-status`, `/api/ai/demand-model`, `/api/ai/forecast`, `/api/ai/forecast-future`.
- Transparent heuristic fallbacks (size-chart, colour-family, catalogue velocity) are clearly
  labelled `trained: false` and only used when a trained artifact is absent.
- Virtual try-on (`/api/ai/try-on`) is an intentional Phase 2 slot — returns `model_not_connected`.

### ML
- Eight techniques implemented from scratch in NumPy + stdlib (`ml/01…08`); Gradient Descent is the shared optimizer.
- Six fit classifiers trained on RentTheRunway clothing-fit (75 features, balanced weights,
  validation-tuned decision weights). Active model: **Gradient Boosting, macro-F1 0.4392** (baseline 0.28).
- Demand: from-scratch Linear Regression on **H&M weekly transactions** — 31.8 M sales → 104 weeks,
  **R² 0.31, MAE 15.0%** (log-units, time-aware); **0.18** under one-step rolling-origin CV. RentTheRunway rental dates are an offline fallback.
- Real artifacts and metrics saved per technique (`ml/*/artifacts/`); no fabricated scores or predictions.

### Documentation
- `README.md`, `ml/README.md`, and `docs/` (MVP scope, datasets, preprocessing, ML responsibilities,
  architecture, roadmap, project structure), plus a written report and a presentation deck.

## Remaining / optional (non-blocking)

1. Phase 2 Virtual Try-On vision pipeline (isolated slot already in place).
2. Optional: back the recommendation / colour-match / size-chart baselines with trained models
   (currently honest heuristics) per the per-model responsibilities in `docs/ML_MODELS.md`.
3. Optional hardening: cross-validation instead of a single split; richer garment-level features
   (cut, fabric, brand sizing) to push past the observed fit-data ceiling (~0.43 macro-F1).
