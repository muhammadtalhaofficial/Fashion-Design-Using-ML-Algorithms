# Random Forest

## MVP role
Robust structured classification such as fit or purchase outcome.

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
F1, ROC-AUC/PR-AUC where applicable, confusion matrix

## Important
Do not invent targets or use features that leak the target.
