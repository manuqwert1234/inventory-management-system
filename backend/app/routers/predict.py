from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Any, Dict, List
import numpy as np

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(
    prefix="/predict",
    tags=["predict"],
    dependencies=[Depends(security.get_current_active_user)]
)

def calculate_daily_average_sales(
    product_id: int, 
    days: int = 30,
    db: Session = Depends(get_db)
) -> float:
    """Calculate average daily sales for a product over the last N days"""
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Get total sales in the period
    total_sales = (
        db.query(func.sum(models.SalesTransaction.quantity_sold))
        .filter(
            models.SalesTransaction.product_id == product_id,
            models.SalesTransaction.created_at.between(start_date, end_date)
        )
        .scalar() or 0
    )
    
    # Calculate average daily sales
    if days > 0:
        return float(total_sales) / days
    return 0.0

@router.get("/stock-depletion/{product_id}")
def predict_stock_depletion(
    product_id: int,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Predict when the product will run out of stock based on historical sales
    Returns the predicted depletion date and days remaining
    """
    # Get the product
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Calculate average daily sales (last 30 days)
    avg_daily_sales = calculate_daily_average_sales(product_id, days=30, db=db)
    
    # If no sales history, return a default prediction
    if avg_daily_sales <= 0:
        return {
            "product_id": product_id,
            "product_name": product.name,
            "current_stock": product.quantity_on_hand,
            "daily_consumption": 0.0,
            "days_remaining": float('inf') if product.quantity_on_hand > 0 else 0.0,
            "depletion_date": None,
            "confidence": "low"
        }
    
    # Calculate days until stock depletion
    days_remaining = product.quantity_on_hand / avg_daily_sales
    depletion_date = datetime.utcnow() + timedelta(days=days_remaining)
    
    # Determine confidence level based on sales history
    confidence = "high"
    if days_remaining > 60:  # Less confident for predictions far in the future
        confidence = "medium"
    
    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_stock": product.quantity_on_hand,
        "daily_consumption": avg_daily_sales,
        "days_remaining": days_remaining,
        "depletion_date": depletion_date.isoformat(),
        "confidence": confidence
    }

@router.get("/reorder-suggestions")
def get_reorder_suggestions(
    threshold_days: int = 7,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """
    Get list of products that might need reordering soon
    based on their current stock levels and sales velocity
    """
    products = db.query(models.Product).all()
    suggestions = []
    
    for product in products:
        # Skip products with no stock
        if product.quantity_on_hand <= 0:
            continue
            
        # Calculate average daily sales
        avg_daily_sales = calculate_daily_average_sales(product.id, days=30, db=db)
        
        # Skip products with no sales history
        if avg_daily_sales <= 0:
            continue
            
        # Calculate days of inventory remaining
        days_remaining = product.quantity_on_hand / avg_daily_sales
        
        # If we have less than threshold_days of inventory, suggest reorder
        if days_remaining <= threshold_days:
            suggestions.append({
                "product_id": product.id,
                "product_name": product.name,
                "current_stock": product.quantity_on_hand,
                "daily_consumption": avg_daily_sales,
                "days_remaining": days_remaining,
                "suggested_reorder": max(avg_daily_sales * 30, 10)  # 30 days of stock or min 10 units
            })
    
    # Sort by days remaining (most urgent first)
    suggestions.sort(key=lambda x: x["days_remaining"])
    return suggestions

@router.get("/depletion/{product_id}")
def get_depletion_prediction(
    product_id: int,
    lookback_days: int = 90,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get depletion prediction for a specific product (alias for stock-depletion with lookback_days parameter)
    """
    # Get the product
    product = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Calculate average daily sales using the lookback_days parameter
    avg_daily_sales = calculate_daily_average_sales(product_id, days=lookback_days, db=db)
    
    # If no sales history, return a default prediction
    if avg_daily_sales <= 0:
        return {
            "product_id": product_id,
            "product_name": product.name,
            "current_stock": product.quantity_on_hand,
            "daily_consumption": 0.0,
            "days_until_depletion": float('inf') if product.quantity_on_hand > 0 else 0.0,
            "depletion_date": None,
            "confidence": "low",
            "reorder_status": "No sales history"
        }
    
    # Calculate days until stock depletion
    days_until_depletion = product.quantity_on_hand / avg_daily_sales if avg_daily_sales > 0 else float('inf')
    depletion_date = datetime.utcnow() + timedelta(days=days_until_depletion) if days_until_depletion != float('inf') else None
    
    # Determine confidence level and reorder status
    confidence = "high"
    if days_until_depletion > 60:
        confidence = "medium"
    elif days_until_depletion == float('inf'):
        confidence = "low"
    
    reorder_status = "Critical" if days_until_depletion <= 7 else "Low Stock" if days_until_depletion <= 30 else "Normal"
    
    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_stock": product.quantity_on_hand,
        "daily_consumption": avg_daily_sales,
        "days_until_depletion": days_until_depletion,
        "depletion_date": depletion_date.isoformat() if depletion_date else None,
        "confidence": confidence,
        "reorder_status": reorder_status
    }
