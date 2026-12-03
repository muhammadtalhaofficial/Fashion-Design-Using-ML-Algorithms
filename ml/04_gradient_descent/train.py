"""Train the explicit gradient-descent model after preprocessing is finalized."""
from .model import LogisticGradientDescent

def build_model():
    return LogisticGradientDescent(learning_rate=0.01, epochs=1000)

if __name__ == "__main__":
    print("Gradient descent implementation is ready.")
    print("Connect it to the documented processed binary classification dataset.")
