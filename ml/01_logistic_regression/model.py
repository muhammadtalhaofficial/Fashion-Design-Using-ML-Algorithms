from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier

# Starter model factory. Dataset-specific preprocessing and target definitions
# belong in train.py after the selected source dataset has been inspected.

def build_model():
    if "01_logistic_regression" == "01_logistic_regression":
        return LogisticRegression(max_iter=1000)
    if "01_logistic_regression" == "02_linear_regression":
        return LinearRegression()
    if "01_logistic_regression" == "03_svm":
        return SVC(probability=True)
    if "01_logistic_regression" == "05_knn":
        return KNeighborsClassifier(n_neighbors=5)
    if "01_logistic_regression" == "06_decision_tree":
        return DecisionTreeClassifier(random_state=42)
    if "01_logistic_regression" == "07_random_forest":
        return RandomForestClassifier(n_estimators=300, random_state=42, n_jobs=-1)
    if "01_logistic_regression" == "08_boosting":
        return GradientBoostingClassifier(random_state=42)
    raise ValueError("Gradient Descent uses its dedicated implementation in train.py")
