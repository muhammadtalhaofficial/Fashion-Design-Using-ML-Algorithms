# Logistic Regression

## MVP role
Binary classification such as purchase likelihood or a supported fit label.

## Required workflow
1. Load the documented processed dataset.
2. Define X and y from the dataset documentation.
3. Split data using a strategy appropriate to the task.
4. Fit preprocessing only on training data.
5. Train the model.
6. Tune supported hyperparameters.
7. Evaluate on untouched test data.
8. Save the fitted preprocessing + model pipeline.
9. Expose prediction through the backend only after evaluation.

## Metrics
ROC-AUC, PR-AUC, precision, recall, F1, log loss, calibration

## Important
Do not invent targets or use features that leak the target.
