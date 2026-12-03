import numpy as np


class LogisticGradientDescent:
    """Simple binary logistic regression optimized with gradient descent."""

    def __init__(self, learning_rate=0.01, epochs=1000):
        self.learning_rate = learning_rate
        self.epochs = epochs
        self.weights = None
        self.bias = 0.0
        self.loss_history = []

    def fit(self, X, y):
        X = np.asarray(X, dtype=float)
        y = np.asarray(y, dtype=float)
        self.weights = np.zeros(X.shape[1], dtype=float)

        for _ in range(self.epochs):
            scores = X @ self.weights + self.bias
            probabilities = 1 / (1 + np.exp(-np.clip(scores, -50, 50)))
            error = probabilities - y

            grad_w = (X.T @ error) / len(X)
            grad_b = error.mean()

            self.weights -= self.learning_rate * grad_w
            self.bias -= self.learning_rate * grad_b

            eps = 1e-9
            loss = -np.mean(
                y * np.log(probabilities + eps)
                + (1 - y) * np.log(1 - probabilities + eps)
            )
            self.loss_history.append(float(loss))

        return self

    def predict_proba(self, X):
        X = np.asarray(X, dtype=float)
        scores = X @ self.weights + self.bias
        p = 1 / (1 + np.exp(-np.clip(scores, -50, 50)))
        return np.column_stack([1 - p, p])

    def predict(self, X):
        return (self.predict_proba(X)[:, 1] >= 0.5).astype(int)
