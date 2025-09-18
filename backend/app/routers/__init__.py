"""
Routers for the API endpoints.
"""
from fastapi import APIRouter

# Import all routers
from . import auth, products, sales, dashboard, predict, ml_analytics

# Create the main API router
api_router = APIRouter()

# Include all routers
api_router.include_router(auth.router)
api_router.include_router(products.router)
api_router.include_router(sales.router)
api_router.include_router(dashboard.router)
api_router.include_router(predict.router)
api_router.include_router(ml_analytics.router, prefix="/ml-analytics", tags=["ML Analytics"])

# Health check endpoint
@api_router.get("/health", status_code=200)
async def health_check():
    """Health check endpoint"""
    return {"status": "ok"}
