from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from datetime import datetime
import os
from contextlib import asynccontextmanager

from . import models, security
from .database import engine, SessionLocal
from .routers import api_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan context manager for FastAPI app"""
    # Create database tables on startup
    print("\n🚀 Starting application...")
    print("🔄 Creating database tables...")
    models.Base.metadata.create_all(bind=engine)
    
    # Create default admin user if not exists
    db = SessionLocal()
    try:
        print("🔐 Initializing admin user...")
        security.create_initial_admin(db)
        print("✅ Database and admin user initialized")
    except Exception as e:
        print(f"❌ Error initializing database: {e}")
    finally:
        db.close()
    
    yield
    
    # Clean up on shutdown
    print("\n🛑 Shutting down...")

# Initialize FastAPI app
app = FastAPI(
    title="Intelligent Inventory Management System",
    description="A full-stack web-based inventory management application with predictive analytics",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json"
)

# Include all API routers first
app.include_router(api_router, prefix="/api")

# Configure CORS with comprehensive settings
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8001",
        "http://localhost:8001",
        "http://127.0.0.1:8000"
    ],
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$",
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=[
        "*",
        "Content-Type",
        "Authorization",
        "Access-Control-Allow-Origin",
        "Access-Control-Allow-Headers",
        "Access-Control-Allow-Methods",
        "X-Requested-With"
    ],
    expose_headers=["*"],
    max_age=86400  # Cache preflight requests for 24 hours
)

# Mount static files for frontend
frontend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../frontend"))
if os.path.exists(frontend_dir):
    app.mount("/", StaticFiles(directory=frontend_dir, html=True), name="frontend")
    print(f"✅ Frontend served from: {frontend_dir}")
else:
    print(f"⚠️  Frontend directory not found at: {frontend_dir}")

@app.get("/api/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "ok",
        "timestamp": datetime.utcnow().isoformat()
    }

@app.get("/api")
async def root():
    """Root API endpoint"""
    return {
        "message": "Welcome to the Intelligent Inventory Management System API",
        "docs": "/api/docs",
        "redoc": "/api/redoc",
        "health": "/api/health"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
