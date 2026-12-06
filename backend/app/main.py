from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .config import settings
from .schemas.ai import (
    SizeRecommendationRequest,
    ColorMatchRequest,
    RecommendationRequest,
    FutureForecastRequest,
    TryOnRequest,
    FitPredictRequest,
    FitSizeRequest,
)
from .services import ai
from .services import analytics
from .services import auth
from .services import orders_store
from .services import products_store
from .services import fit_model
from .services import fit_tree
from .services import fit_forest
from .services import fit_boost
from .services import fit_svm
from .services import fit_knn

import json
from pathlib import Path

_ML = Path(__file__).resolve().parents[2] / "ml"
# Prefer the most complete comparison available.
_COMPARISON_PATHS = [
    _ML / "05_knn" / "artifacts" / "comparison.json",
    _ML / "03_svm" / "artifacts" / "comparison.json",
    _ML / "08_boosting" / "artifacts" / "comparison.json",
    _ML / "07_random_forest" / "artifacts" / "comparison.json",
    _ML / "06_decision_tree" / "artifacts" / "comparison.json",
]

_SERVICE_BY_KEY = {
    "gradient_boosting": fit_boost,
    "random_forest": fit_forest,
    "decision_tree": fit_tree,
    "svm": fit_svm,
    "knn": fit_knn,
    "logistic_regression": fit_model,
}


def _read_comparison():
    for path in _COMPARISON_PATHS:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    return None


def _active_fit_service():
    """Serve the model the comparison marks active (best macro-F1); fall back to
    the strongest available by a fixed priority."""
    comp = _read_comparison()
    if comp:
        svc = _SERVICE_BY_KEY.get(comp.get("active_model", ""))
        if svc and svc.is_ready():
            return svc
    for svc in (fit_boost, fit_forest, fit_tree, fit_svm, fit_knn, fit_model):
        if svc.is_ready():
            return svc
    return fit_model

app = FastAPI(title=settings.app_name, version="0.2.0")

# Allow the Vite storefront (any localhost port in dev) to call the API.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["*"],
    allow_headers=["*"],
    allow_credentials=False,
)


@app.get("/health")
def health():
    return {"status": "ok", "environment": settings.environment}


@app.post("/api/ai/size-recommendation")
def ai_size(payload: SizeRecommendationRequest):
    m = payload.measurements
    return ai.size_recommendation(payload.product_id, m.chest, m.waist, m.hips)


@app.post("/api/ai/color-match")
def ai_color(payload: ColorMatchRequest):
    return ai.color_matches(payload.product_id, payload.mode)


@app.post("/api/ai/recommendations")
def ai_recommendations(payload: RecommendationRequest):
    return ai.recommendations(payload.product_id, payload.limit)


@app.post("/api/ai/forecast")
def ai_forecast():
    return ai.forecast()


@app.post("/api/ai/forecast-future")
def ai_forecast_future(payload: FutureForecastRequest):
    return ai.forecast_future(payload.horizon)


@app.post("/api/ai/try-on")
def ai_try_on(payload: TryOnRequest):
    return ai.try_on(payload.product_id, payload.color, payload.size, payload.subject_type)


@app.get("/api/ai/fit-model-status")
def ai_fit_status():
    name = {fit_boost: "Gradient Boosting", fit_forest: "Random Forest", fit_tree: "Decision Tree",
            fit_svm: "SVM", fit_knn: "KNN", fit_model: "Logistic Regression"}
    svc = _active_fit_service()
    all_svcs = (fit_boost, fit_forest, fit_tree, fit_svm, fit_knn, fit_model)
    return {
        "trained_model_available": any(s.is_ready() for s in all_svcs),
        "active_model": name.get(svc) if svc.is_ready() else None,
        "logistic_regression": fit_model.is_ready(),
        "svm": fit_svm.is_ready(),
        "knn": fit_knn.is_ready(),
        "decision_tree": fit_tree.is_ready(),
        "random_forest": fit_forest.is_ready(),
        "gradient_boosting": fit_boost.is_ready(),
    }


@app.post("/api/ai/fit-predict")
def ai_fit_predict(payload: FitPredictRequest):
    """Trained fit classifier: P(small/fit/large) for a given body + size.

    Serves the strongest available model (Random Forest > Decision Tree >
    Logistic Regression baseline).
    """
    return _active_fit_service().predict(payload.model_dump())


@app.get("/api/ai/model-comparison")
def ai_model_comparison():
    """Head-to-head fit-model metrics (baseline vs LR vs DT vs Random Forest)."""
    for path in _COMPARISON_PATHS:
        if path.exists():
            return json.loads(path.read_text(encoding="utf-8"))
    return {"status": "unavailable"}


_DEMAND_LR = _ML / "02_linear_regression" / "artifacts" / "demand_lr.json"


@app.get("/api/ai/demand-model")
def ai_demand_model():
    """Trained Linear Regression demand model (H&M weekly history + forecast).

    Returns `unavailable` until transactions_train.csv is downloaded and
    ml/02_linear_regression/train.py has produced the artifact.
    """
    if _DEMAND_LR.exists():
        return json.loads(_DEMAND_LR.read_text(encoding="utf-8"))
    return {"status": "unavailable"}


@app.get("/api/ai/sentiment")
def ai_sentiment():
    """Review-sentiment summary: distribution, metrics and top issues (trained NB)."""
    return analytics.sentiment_summary()


class SentimentTextRequest(BaseModel):
    text: str = ""


@app.post("/api/ai/sentiment-predict")
def ai_sentiment_predict(payload: SentimentTextRequest):
    """Classify arbitrary feedback text with the trained Naive Bayes model."""
    return analytics.predict_sentiment(payload.text)


@app.get("/api/ai/segments")
def ai_segments():
    """K-Means customer segments (trained on H&M customers.csv)."""
    return analytics.segments()


@app.get("/api/ai/sales")
def ai_sales():
    """Monthly sales + top/least sellers (aggregated from H&M transactions)."""
    return analytics.sales()


@app.get("/api/ai/geography")
def ai_geography():
    """Customers / orders / revenue by country (UCI Online Retail II)."""
    return analytics.geography()


# -------------------------------------------------------------------------
# Admin auth — server-side credential check + signed session token.
# -------------------------------------------------------------------------
class LoginPayload(BaseModel):
    user: str
    password: str


def require_admin(authorization: str | None = Header(default=None)) -> str:
    """Dependency: require a valid 'Authorization: Bearer <token>' admin token."""
    token = authorization.split(" ", 1)[1] if authorization and " " in authorization else authorization
    user = auth.verify_token(token)
    if not user:
        raise HTTPException(status_code=401, detail="Admin authentication required")
    return user


@app.post("/api/admin/login")
def admin_login(payload: LoginPayload):
    if not auth.verify_credentials(payload.user, payload.password):
        raise HTTPException(status_code=401, detail="Incorrect username or password")
    return {"token": auth.make_token(payload.user.strip().lower()), "user": payload.user.strip().lower()}


@app.get("/api/admin/me")
def admin_me(user: str = Depends(require_admin)):
    return {"user": user}


# -------------------------------------------------------------------------
# Custom products — server-side store (sqlite), mirrored to the frontend.
# -------------------------------------------------------------------------
class CustomProductPayload(BaseModel):
    id: str
    name: str
    category: str
    gender: str = "Unisex"
    priceUsd: float = 0
    tagline: str = ""
    description: str = ""
    colorName: str = ""
    colorSwatch: str = ""
    colorFamily: str = ""
    images: list[str] = []
    createdAt: int = 0


@app.get("/api/products/custom")
def list_custom_products():
    """All admin-added products, newest first (server source of truth)."""
    return {"products": products_store.list_all()}


@app.post("/api/products/custom")
def create_custom_product(payload: CustomProductPayload, _: str = Depends(require_admin)):
    return products_store.upsert(payload.model_dump())


@app.put("/api/products/custom/{product_id}")
def update_custom_product(product_id: str, payload: CustomProductPayload, _: str = Depends(require_admin)):
    data = payload.model_dump()
    data["id"] = product_id
    return products_store.upsert(data)


@app.delete("/api/products/custom/{product_id}")
def delete_custom_product(product_id: str, _: str = Depends(require_admin)):
    return {"deleted": products_store.delete(product_id)}


# -------------------------------------------------------------------------
# Orders — MOCK checkout. Records an order server-side; takes NO payment.
# -------------------------------------------------------------------------
class OrderItem(BaseModel):
    productId: str
    name: str = ""
    size: str = ""
    colorName: str = ""
    qty: int = 1
    priceUsd: float = 0


class OrderPayload(BaseModel):
    customerName: str = ""
    email: str = ""
    address: str = ""
    items: list[OrderItem] = []


@app.post("/api/orders")
def create_order(payload: OrderPayload):
    """Record a mock order (no payment is processed, no card data collected)."""
    data = payload.model_dump()
    if not data["items"]:
        raise HTTPException(status_code=400, detail="Cannot place an empty order")
    return orders_store.create(data)


@app.get("/api/orders")
def list_orders(_: str = Depends(require_admin)):
    """Admin-only: recent orders."""
    return {"orders": orders_store.list_all()}


@app.post("/api/ai/fit-size")
def ai_fit_size(payload: FitSizeRequest):
    """Trained model as a size recommender: the size maximising P(fit)."""
    data = payload.model_dump()
    candidates = data.pop("candidates")
    return fit_model.recommend_size(data, candidates)
