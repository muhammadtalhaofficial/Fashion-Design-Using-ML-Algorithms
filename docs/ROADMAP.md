# Roadmap

## Phase 1 — University ML MVP

Priority order:
1. Preserve the one-page visual experience.
2. Finalize database schema and product/inventory data.
3. Select datasets and document licenses/terms.
4. Download manageable subsets where allowed.
5. Perform EDA.
6. Clean and preprocess datasets.
7. Implement all eight required ML techniques.
8. Evaluate models and select strong candidates.
9. Save preprocessing pipelines and model artifacts.
10. Add FastAPI prediction endpoints.
11. Connect frontend AI panels to real endpoints.
12. Add inventory-aware recommendation filtering.
13. Test, optimize, document and present.

## Phase 2 — Advanced AI / Virtual Try-On

After the ML MVP is complete and time/compute are available:
- image quality validation
- person detection
- pose analysis
- garment processing
- virtual try-on model integration
- output validation
- GPU/cloud execution strategy

VTO must be isolated behind a service interface so it can be added without redesigning the core store.

## Phase 3 — Commercialization

Only after validating the university MVP:
- production hosting
- managed database/storage
- payment integration
- privacy/legal review
- model monitoring
- scalable inference
- analytics
- commercial data/license review
