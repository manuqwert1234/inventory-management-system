from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

from ... import models, schemas
from ...database import get_db
from ..dependencies import get_current_user

router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"],
    dependencies=[Depends(get_current_user)]
)

@router.get("/summary")
def get_dashboard_summary(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """
    Get key performance indicators (KPIs) for the dashboard
    """
    # Get total number of products
    total_products = db.query(models.Product).count()
    
    # Get total inventory value (sum of quantity_on_hand * cost_price)
    inventory_value = db.query(
        models.Product.quantity_on_hand * models.Product.cost_price
    ).scalar() or 0
    
    # Get total revenue for the last 30 days
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    total_revenue = db.query(
        models.SalesTransaction.total_revenue
    ).filter(
        models.SalesTransaction.transaction_time >= thirty_days_ago
    ).scalar() or 0
    
    # Get count of low stock items (quantity < 10)
    low_stock_count = db.query(models.Product).filter(
        models.Product.quantity_on_hand < 10
    ).count()
    
    return {
        "total_products": total_products,
        "inventory_value": float(inventory_value) if inventory_value else 0,
        "revenue_last_30_days": float(total_revenue) if total_revenue else 0,
        "low_stock_items": low_stock_count
    }

@router.get("/top_selling_products")
def get_top_selling_products(
    days: int = 90,
    limit: int = 5,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """
    Get top selling products by quantity sold
    """
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Query top selling products
    top_products = db.query(
        models.Product.id,
        models.Product.name,
        models.Product.sku,
        models.func.sum(models.SalesTransaction.quantity_sold).label("total_quantity"),
        models.func.sum(models.SalesTransaction.total_revenue).label("total_revenue")
    ).join(
        models.SalesTransaction,
        models.Product.id == models.SalesTransaction.product_id
    ).filter(
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).group_by(
        models.Product.id
    ).order_by(
        models.func.sum(models.SalesTransaction.quantity_sold).desc()
    ).limit(limit).all()
    
    return [
        {
            "id": product_id,
            "name": name,
            "sku": sku,
            "quantity_sold": int(total_quantity) if total_quantity else 0,
            "total_revenue": float(total_revenue) if total_revenue else 0
        }
        for product_id, name, sku, total_quantity, total_revenue in top_products
    ]

@router.get("/sales_over_time")
def get_sales_over_time(
    days: int = 30,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """
    Get sales data over time for the specified number of days
    """
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Query sales data grouped by day
    sales_data = db.query(
        models.func.date(models.SalesTransaction.transaction_time).label("sale_date"),
        models.func.sum(models.SalesTransaction.total_revenue).label("daily_revenue")
    ).filter(
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).group_by(
        models.func.date(models.SalesTransaction.transaction_time)
    ).order_by(
        models.func.date(models.SalesTransaction.transaction_time)
    ).all()
    
    # Create a complete date range with zero values for days without sales
    result_map = {}
    current_date = start_date.date()
    while current_date <= end_date.date():
        result_map[current_date.isoformat()] = 0.0
        current_date += timedelta(days=1)
    
    # Update with actual sales data
    for sale_date, daily_revenue in sales_data:
        if sale_date:
            result_map[sale_date.isoformat()] = float(daily_revenue) if daily_revenue else 0.0
    
    # Convert to list of dictionaries
    result = [
        {"date": date, "revenue": revenue}
        for date, revenue in sorted(result_map.items())
    ]
    
    return result

@router.get("/low_stock_products")
def get_low_stock_products(
    threshold: int = 10,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """
    Get products with stock levels below the specified threshold
    """
    low_stock_products = db.query(
        models.Product.id,
        models.Product.name,
        models.Product.sku,
        models.Product.quantity_on_hand,
        models.Product.cost_price,
        models.Product.selling_price
    ).filter(
        models.Product.quantity_on_hand < threshold
    ).all()
    
    return [
        {
            "id": product_id,
            "name": name,
            "sku": sku,
            "quantity_on_hand": quantity_on_hand,
            "cost_price": float(cost_price) if cost_price else 0,
            "selling_price": float(selling_price) if selling_price else 0
        }
        for product_id, name, sku, quantity_on_hand, cost_price, selling_price in low_stock_products
    ]
