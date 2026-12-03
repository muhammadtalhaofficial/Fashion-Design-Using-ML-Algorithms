# Database schema planning

Initial entities:
- products
- product_variants
- inventory
- customers
- customer_measurements
- interactions
- orders
- order_items
- model_registry

Indexes should cover common product filters, inventory lookups, order/customer lookups, and recommendation retrieval paths.

Use migrations rather than editing production schema manually.
