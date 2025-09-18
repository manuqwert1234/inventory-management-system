from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from .. import models, schemas, security
from ..database import get_db

router = APIRouter(
    prefix="/sales",
    tags=["sales"],
    dependencies=[Depends(security.get_current_active_user)]
)

@router.get("/", response_model=List[schemas.SalesTransaction])
def list_sales(
    skip: int = 0, 
    limit: int = 100, 
    db: Session = Depends(get_db)
):
    """List all sales transactions with pagination"""
    sales = db.query(models.SalesTransaction).offset(skip).limit(limit).all()
    return sales

@router.post("/", response_model=schemas.SalesTransaction, status_code=status.HTTP_201_CREATED)
def create_sale(
    sale: schemas.SalesTransactionCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(security.get_current_active_user)
):
    """Record a new sales transaction"""
    # Get the product
    db_product = db.query(models.Product).filter(models.Product.id == sale.product_id).first()
    if db_product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if enough stock is available
    if db_product.quantity_on_hand < sale.quantity_sold:
        raise HTTPException(status_code=400, detail="Insufficient stock")
    
    # Calculate total revenue
    total_revenue = db_product.selling_price * sale.quantity_sold
    
    # Create the sale
    db_sale = models.SalesTransaction(
        product_id=sale.product_id,
        quantity_sold=sale.quantity_sold,
        total_revenue=total_revenue,
        user_id=current_user.id
    )
    
    # Update product quantity
    db_product.quantity_on_hand -= sale.quantity_sold
    
    db.add(db_sale)
    db.add(db_product)
    db.commit()
    db.refresh(db_sale)
    return db_sale

@router.get("/recent", response_model=List[schemas.SalesTransaction])
def get_recent_sales(
    days: int = 7,
    limit: int = 100,
    db: Session = Depends(get_db)
):
    """Get recent sales within the last N days"""
    from datetime import datetime, timedelta
    
    cutoff_date = datetime.utcnow() - timedelta(days=days)
    sales = (
        db.query(models.SalesTransaction)
        .filter(models.SalesTransaction.created_at >= cutoff_date)
        .order_by(models.SalesTransaction.created_at.desc())
        .limit(limit)
        .all()
    )
    return sales
