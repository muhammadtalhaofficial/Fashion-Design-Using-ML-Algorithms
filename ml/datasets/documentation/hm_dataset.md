# H&M Personalized Fashion Recommendations

Source: Kaggle
URL: https://www.kaggle.com/competitions/h-and-m-personalized-fashion-recommendations/data

Purpose in MVP:
- recommendation experiments
- purchase/interaction modeling when a defensible target is constructed
- aggregated sales/demand experiments

Preparation:
1. Keep original files in `ml/datasets/raw/`.
2. Inspect customer, article and transaction tables.
3. Define the target before modeling.
4. Remove leakage from features.
5. Aggregate transactions carefully for demand tasks.
6. Use chronological validation for forecasting.
7. Save processed subsets under `ml/datasets/processed/`.

Note: the dataset is large. A documented subset may be required for local development. Review current competition rules and terms before redistribution or commercial use.
