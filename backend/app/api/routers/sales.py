from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from typing import List, Dict, Any

from ... import models, schemas
from ...database import get_db
from ..dependencies import get_current_user

router = APIRouter(
    prefix="/api/sales",
    tags=["Sales"],
    dependencies=[Depends(get_current_user)]
)

@router.post("/record", response_model=schemas.SalesTransaction)
def record_sale(
    sale: schemas.SalesTransactionCreate,
    db: Session = Depends(get_db)
):
    # Get the product
    db_product = db.query(models.Product).filter(
        models.Product.id == sale.product_id
    ).first()
    
    if db_product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found"
        )
    
    # Check if there's enough stock
    if db_product.quantity_on_hand < sale.quantity_sold:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Insufficient stock"
        )
    
    # Calculate total revenue
    total_revenue = sale.quantity_sold * db_product.selling_price
    
    # Create sales transaction
    db_sale = models.SalesTransaction(
        product_id=sale.product_id,
        quantity_sold=sale.quantity_sold,
        total_revenue=total_revenue
    )
    
    # Update product quantity
    db_product.quantity_on_hand -= sale.quantity_sold
    
    db.add(db_sale)
    db.add(db_product)
    db.commit()
    db.refresh(db_sale)
    
    return db_sale

@router.get("/summary")
def get_sales_summary(
    days: int = 30,
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Get total number of products
    total_products = db.query(models.Product).count()
    
    # Get total inventory value
    inventory_value = db.query(
        models.Product.quantity_on_hand * models.Product.cost_price
    ).scalar() or 0
    
    # Get total revenue for the period
    total_revenue = db.query(
        models.SalesTransaction.total_revenue
    ).filter(
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).scalar() or 0
    
    return {
        "total_products": total_products,
        "inventory_value": float(inventory_value) if inventory_value else 0,
        "total_revenue": float(total_revenue) if total_revenue else 0,
        "period_start": start_date,
        "period_end": end_date
    }

@router.get("/top-selling")
def get_top_selling_products(
    days: int = 90,
    limit: int = 5,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Query top selling products
    top_products = db.query(
        models.Product.name,
        models.Product.sku,
        models.SalesTransaction.quantity_sold,
        models.SalesTransaction.total_revenue
    ).join(
        models.SalesTransaction,
        models.Product.id == models.SalesTransaction.product_id
    ).filter(
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).group_by(
        models.Product.id,
        models.SalesTransaction.quantity_sold,
        models.SalesTransaction.total_revenue
    ).order_by(
        models.SalesTransaction.quantity_sold.desc()
    ).limit(limit).all()
    
    return [
        {
            "name": name,
            "sku": sku,
            "quantity_sold": quantity_sold,
            "total_revenue": float(total_revenue) if total_revenue else 0
        }
        for name, sku, quantity_sold, total_revenue in top_products
    ]

@router.get("/over-time")
def get_sales_over_time(
    days: int = 30,
    db: Session = Depends(get_db)
) -> List[Dict[str, Any]]:
    # Calculate date range
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)
    
    # Query sales data grouped by day
    sales_data = db.query(
        models.SalesTransaction.transaction_time,
        models.SalesTransaction.total_revenue
    ).filter(
        models.SalesTransaction.transaction_time.between(start_date, end_date)
    ).all()
    
    # Initialize daily sales dictionary
    daily_sales = {}
    current_date = start_date.date()
    while current_date <= end_date.date():
        daily_sales[current_date] = 0.0
        current_date += timedelta(days=1)
    
    # Populate with actual sales data
    for transaction_time, revenue in sales_data:
        date = transaction_time.date()
        if date in daily_sales:
            daily_sales[date] += float(revenue) if revenue else 0
    
    # Convert to list of dictionaries
    result = [
        {"date": date.isoformat(), "revenue": revenue}
        for date, revenue in sorted(daily_sales.items())
    ]
    
    return result
