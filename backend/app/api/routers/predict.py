from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import Dict, Any, Optional
import numpy as np

from ... import models, schemas
from ...database import get_db
from ..dependencies import get_current_user

router = APIRouter(
    prefix="/api/predict",
    tags=["Predictions"],
    dependencies=[Depends(get_current_user)]
)

def calculate_depletion(
    product_id: int,
    lookback_days: int = 90,
    db: Session = None
) -> Dict[str, Any]:
    """
    Calculate the predicted days until depletion for a product
    """
    # Get the product
    product = db.query(models.Product).filter(
        models.Product.id == product_id
    ).first()
    
    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # If there's no stock, return immediately
    if product.quantity_on_hand <= 0:
        return {
            "product_id": product_id,
            "product_name": product.name,
            "current_stock": 0,
            "days_until_depletion": 0,
            "reorder_status": "Out of Stock"
        }
    
    # Calculate date range for historical data
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=lookback_days)
    
    # Get sales data for the product
    sales_data = db.query(
        models.func.date(models.SalesTransaction.transaction_time).label("sale_date"),
        models.func.sum(models.SalesTransaction.quantity_sold).label("daily_quantity")
    ).filter(
        models.SalesTransaction.product_id == product_id,
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).group_by(
        models.func.date(models.SalesTransaction.transaction_time)
    ).order_by(
        models.func.date(models.SalesTransaction.transaction_time)
    ).all()
    
    # If no sales data, return based on stock status
    if not sales_data:
        return {
            "product_id": product_id,
            "product_name": product.name,
            "current_stock": product.quantity_on_hand,
            "days_until_depletion": float('inf'),
            "reorder_status": "No Sales Data"
        }
    
    # Calculate average daily sales
    daily_sales = [sale.daily_quantity for sale in sales_data]
    avg_daily_sales = sum(daily_sales) / len(daily_sales) if daily_sales else 0
    
    # Calculate days until depletion
    if avg_daily_sales <= 0:
        days_until_depletion = float('inf')
        reorder_status = "No Sales"
    else:
        days_until_depletion = product.quantity_on_hand / avg_daily_sales
        
        # Determine reorder status
        if days_until_depletion <= 7:
            reorder_status = "Reorder Now"
        elif days_until_depletion <= 14:
            reorder_status = "Reorder Soon"
        else:
            reorder_status = "OK"
    
    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_stock": product.quantity_on_hand,
        "average_daily_sales": avg_daily_sales,
        "days_until_depletion": round(days_until_depletion, 2),
        "reorder_status": reorder_status
    }

@router.get("/depletion/{product_id}")
async def predict_depletion(
    product_id: int,
    lookback_days: int = 90,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Predict when a product will run out of stock based on historical sales
    """
    return calculate_depletion(product_id, lookback_days, db)

@router.get("/low-stock-forecast")
async def get_low_stock_forecast(
    threshold: int = 10,
    lookback_days: int = 90,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get forecast for all low-stock items
    """
    # Get low stock products
    low_stock_products = db.query(models.Product).filter(
        models.Product.quantity_on_hand < threshold
    ).all()
    
    # Calculate depletion for each product
    forecasts = []
    for product in low_stock_products:
        forecast = calculate_depletion(product.id, lookback_days, db)
        forecasts.append(forecast)
    
    # Sort by days until depletion (ascending)
    forecasts.sort(key=lambda x: x["days_until_depletion"] if isinstance(x["days_until_depletion"], (int, float)) else float('inf'))
    
    return {
        "forecasts": forecasts,
        "threshold": threshold,
        "lookback_days": lookback_days,
        "total_low_stock_items": len(forecasts)
    }
