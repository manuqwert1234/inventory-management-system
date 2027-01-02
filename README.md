# Inventory and sales management

A shopkeeper can record sales, monitor stock and investigate unusual transactions in one application.

- [Shopkeeper guide](SHOPKEEPER_USER_GUIDE.md) covers the day-to-day workflow.
- [Architecture and API reference](CODEBASE_DOCUMENTATION.md) maps the frontend, backend, database and endpoints.
- [Analytics implementation](backend/app/routers/ml_analytics.py) shows how sales history becomes forecasts and anomaly flags.

## Reading the analytics

The forecasting endpoint fits linear regression to historical sales features. Some labels say “ARIMA-like” but the implementation does not fit an ARIMA model. Treat the forecast as a baseline for planning.

The anomaly endpoint uses Isolation Forest. Its sensitivity controls the expected fraction of outliers. Inspect flagged records against the underlying sales before making stock adjustments.
