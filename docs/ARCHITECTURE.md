# System Architecture

## Current one-page frontend

The supplied NIMBUS 23°N visual direction remains the presentation layer. It is a single-page experience with:
- sticky navigation
- interactive product studio
- lookbook comparison
- product technical specifications
- studio image gallery
- shopping bag

The MVP update adds an AI-focused layer without replacing the existing visual language.

## Target application architecture

```text
Next.js/React frontend
        |
        | REST/JSON
        v
FastAPI backend
        |
        +---- Product / Inventory services
        |
        +---- Recommendation service
        |
        +---- Size/Fit prediction service
        |
        +---- Purchase prediction service
        |
        +---- Demand forecasting service
        |
        v
PostgreSQL
        |
        +---- products
        +---- inventory
        +---- customers
        +---- interactions
        +---- orders
        +---- model metadata

ML training environment
        |
        +---- datasets
        +---- preprocessing
        +---- training
        +---- evaluation
        +---- saved model artifacts
```

## Performance requirements

- Reuse loaded model instances.
- Avoid loading models on every request.
- Cache appropriate catalog/recommendation results.
- Add database indexes for common filters and joins.
- Paginate product/order lists.
- Avoid N+1 queries.
- Optimize product images.
- Lazy-load non-critical UI.
- Batch offline feature generation where useful.
- Use background processing for expensive jobs.
- Clean up temporary files.
- Validate API payloads and uploads.
- Log model inference failures and latency.

## Security

- Never hard-code secrets.
- Use environment variables.
- Validate uploaded files and size limits.
- Authorize admin operations.
- Minimize collection of personal measurement data.
- Document retention/deletion expectations.
