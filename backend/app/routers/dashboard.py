from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import datetime, timedelta
from typing import List, Dict, Any

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(
    prefix="/dashboard",
    tags=["dashboard"],
    dependencies=[Depends(security.get_current_active_user)]
)

@router.get("/kpi")
def get_kpis(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Get key performance indicators for the dashboard"""
    # Total products
    total_products = db.query(func.count(models.Product.id)).scalar() or 0
    
    # Low stock items (quantity < 10)
    low_stock_items = (
        db.query(func.count(models.Product.id))
        .filter(models.Product.quantity_on_hand < 10)
        .scalar() or 0
    )
    
    # Total sales revenue (last 30 days)
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    total_revenue = (
        db.query(func.coalesce(func.sum(models.SalesTransaction.total_revenue), 0))
        .filter(models.SalesTransaction.created_at >= thirty_days_ago)
        .scalar() or 0
    )
    
    # Sales count (last 30 days)
    sales_count = (
        db.query(func.count(models.SalesTransaction.id))
        .filter(models.SalesTransaction.created_at >= thirty_days_ago)
        .scalar() or 0
    )
    
    return {
        "total_products": total_products,
        "low_stock_items": low_stock_items,
        "total_revenue": float(total_revenue) if total_revenue else 0.0,
        "sales_count": sales_count,
    }

@router.get("/sales-trend")
def get_sales_trend(
    days: int = 30,
    db: Session = Depends(get_db)
) -> Dict[str, List[Dict[str, Any]]]:
    """Get sales trend data for the dashboard chart"""
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Generate all dates in the range
    date_series = [
        start_date + timedelta(days=i) 
        for i in range((end_date - start_date).days + 1)
    ]
    
    # Get sales data grouped by date
    sales_data = (
        db.query(
            func.date(models.SalesTransaction.created_at).label("sale_date"),
            func.sum(models.SalesTransaction.quantity_sold).label("total_quantity"),
            func.sum(models.SalesTransaction.total_revenue).label("total_revenue")
        )
        .filter(models.SalesTransaction.created_at.between(start_date, end_date))
        .group_by(func.date(models.SalesTransaction.created_at))
        .all()
    )
    
    # Convert to dictionary for easier lookup
    sales_dict = {
        row.sale_date: {
            "quantity": row.total_quantity or 0,
            "revenue": float(row.total_revenue) if row.total_revenue else 0.0
        }
        for row in sales_data
    }
    
    # Generate the response with all dates in the range
    response = [
        {
            "date": date.date().isoformat(),
            "quantity": sales_dict.get(date.date(), {}).get("quantity", 0),
            "revenue": sales_dict.get(date.date(), {}).get("revenue", 0.0)
        }
        for date in date_series
    ]
    
    return {"data": response}

@router.get("/top-products")
def get_top_products(
    limit: int = 5,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """Get top selling products"""
    top_products = (
        db.query(
            models.Product,
            func.sum(models.SalesTransaction.quantity_sold).label("total_sold")
        )
        .join(models.SalesTransaction)
        .group_by(models.Product.id)
        .order_by(func.sum(models.SalesTransaction.quantity_sold).desc())
        .limit(limit)
        .all()
    )
    
    return [
        {
            "id": product.id,
            "name": product.name,
            "total_sold": int(total_sold) if total_sold else 0,
            "revenue": float(
                db.query(func.sum(models.SalesTransaction.total_revenue))
                .filter(models.SalesTransaction.product_id == product.id)
                .scalar() or 0
            )
        }
        for product, total_sold in top_products
    ]

@router.get("/low_stock_products")
def get_low_stock_products(
    threshold: int = 10,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    """Get products with stock levels below the specified threshold"""
    low_stock_products = (
        db.query(models.Product)
        .filter(models.Product.quantity_on_hand < threshold)
        .all()
    )
    
    return [
        {
            "id": product.id,
            "name": product.name,
            "sku": product.sku,
            "quantity_on_hand": product.quantity_on_hand,
            "cost_price": float(product.cost_price) if product.cost_price else 0,
            "selling_price": float(product.selling_price) if product.selling_price else 0,
            "supplier": product.supplier
        }
        for product in low_stock_products
    ]
