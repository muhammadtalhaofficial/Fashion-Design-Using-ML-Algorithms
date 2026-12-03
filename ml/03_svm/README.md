# Support Vector Machine

## MVP role
Fit classification or another suitable structured fashion classification target.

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
Accuracy, precision, recall, F1, confusion matrix

## Important
Do not invent targets or use features that leak the target.
