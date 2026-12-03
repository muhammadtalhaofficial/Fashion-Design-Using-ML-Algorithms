# AI-Powered Fashion Store — Official MVP Scope

## 1. Product goal

Build a premium one-page fashion e-commerce experience that uses traditional ML to provide useful, measurable predictions and recommendations. The application is designed for a university MVP first and can later evolve into a commercial product.

## 2. MVP boundary

### Included
- One-page storefront experience
- Product browsing and technical product detail
- Product color and size selection
- Shopping bag and basic checkout/order confirmation
- Customer profile inputs relevant to recommendations
- AI size/fit recommendation
- Similar-product recommendation
- Color/outfit recommendation
- Purchase-likelihood prediction
- Sales/demand forecasting
- Inventory-aware recommendation filtering
- Structured fashion assistant
- Admin-oriented product/inventory data model
- Dataset preparation and ML evaluation workflow
- All eight required ML techniques

### Deferred
- Virtual Try-On
- Pose estimation
- Garment segmentation
- Generative image synthesis
- Heavy GPU inference
- Advanced LLM assistant
- Production payment gateway
- Full commercial logistics stack

## 3. Customer flow

1. Customer opens the one-page store.
2. Customer browses the product studio/lookbook.
3. Customer selects a garment.
4. Customer selects a color/size or opens the AI size advisor.
5. The recommendation engine evaluates suitable products using available inventory.
6. Customer can request Contrast, Matching, or Best AI Match color recommendations.
7. Customer can add an item to the bag.
8. Customer completes the basic checkout flow.

## 4. ML features

### Size and fit
Inputs should be supported by the selected fit dataset and product size chart, such as relevant measurements, usual size, product category, and fit preference.

Outputs:
- Recommended size
- Optional alternative size
- Fit class/confidence only when supported by the trained model and evaluation

The system must not claim that an image or a model confidence percentage proves physical fit.

### Product recommendation
KNN and/or other suitable ranking logic can retrieve similar products from structured product attributes. Recommendations must be filtered against current inventory and size availability.

### Purchase likelihood
Logistic Regression is a suitable baseline when the dataset contains appropriate customer/product interaction labels. The output is an estimated probability, not a guarantee of purchase.

### Sales/demand
Linear Regression and Boosting can be evaluated for numerical demand targets when timestamped sales history is available. Time-aware validation is required.

### Fit classification
SVM, Decision Tree, Random Forest, and Boosting can be compared on suitable fit-labeled data.

### Gradient Descent
Implement gradient descent explicitly as an optimization method for a differentiable regression/classification objective. Document convergence and compare it with a library baseline where useful.

## 5. MVP success criteria

The MVP is successful when:
- Each required algorithm has a documented role.
- Dataset source and target are explicitly documented.
- Preprocessing is reproducible.
- No preprocessing leakage occurs.
- Models are evaluated with appropriate metrics.
- At least the strongest models are integrated into backend prediction services.
- Frontend displays real API-backed results for the integrated models.
- Recommendations respect inventory.
- Code is modular, testable, and reasonably optimized.
