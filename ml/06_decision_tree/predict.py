"""Inference entry point.

Load a saved fitted pipeline and run predictions against validated API input.
"""
from pathlib import Path
import joblib

MODEL_PATH = Path("ml/artifacts/model.joblib")


def predict(X):
    if not MODEL_PATH.exists():
        raise FileNotFoundError("Trained model artifact is not available yet.")
    model = joblib.load(MODEL_PATH)
    return model.predict(X)
