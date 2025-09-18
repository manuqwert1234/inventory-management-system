from pydantic import BaseModel, EmailStr, Field, condecimal
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

# Token schemas
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    username: Optional[str] = None

# User schemas
class UserBase(BaseModel):
    username: str
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = True
    is_admin: Optional[bool] = False

class UserCreate(UserBase):
    password: str

class UserUpdate(UserBase):
    password: Optional[str] = None

class UserInDBBase(UserBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class User(UserInDBBase):
    pass

# Product schemas
class ProductBase(BaseModel):
    sku: str
    name: str
    description: Optional[str] = None
    quantity_on_hand: int = Field(ge=0)
    cost_price: condecimal(max_digits=10, decimal_places=2) = Field(ge=0)
    selling_price: condecimal(max_digits=10, decimal_places=2) = Field(ge=0)
    supplier: Optional[str] = None

class ProductCreate(ProductBase):
    pass

class ProductUpdate(ProductBase):
    sku: Optional[str] = None
    name: Optional[str] = None
    quantity_on_hand: Optional[int] = Field(default=None, ge=0)
    cost_price: Optional[condecimal(max_digits=10, decimal_places=2)] = Field(default=None, ge=0)
    selling_price: Optional[condecimal(max_digits=10, decimal_places=2)] = Field(default=None, ge=0)

class Product(ProductBase):
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# Sales schemas
class SalesTransactionBase(BaseModel):
    product_id: int
    quantity_sold: int = Field(gt=0)

class SalesTransactionCreate(SalesTransactionBase):
    pass

class SalesTransactionUpdate(SalesTransactionBase):
    product_id: Optional[int] = None
    quantity_sold: Optional[int] = Field(default=None, gt=0)

class SalesTransaction(SalesTransactionBase):
    id: int
    total_revenue: float
    transaction_time: datetime
    created_at: datetime
    updated_at: datetime
    user_id: Optional[int] = None

    class Config:
        from_attributes = True

# Dashboard schemas
class KPIs(BaseModel):
    total_products: int
    low_stock_items: int
    total_revenue: float
    sales_count: int

class SalesTrendDataPoint(BaseModel):
    date: str
    quantity: int
    revenue: float

class SalesTrendResponse(BaseModel):
    data: List[SalesTrendDataPoint]

class TopProduct(BaseModel):
    id: int
    name: str
    total_sold: int
    revenue: float

# Prediction schemas
class StockDepletionPrediction(BaseModel):
    product_id: int
    product_name: str
    current_stock: int
    daily_consumption: float
    days_remaining: float
    depletion_date: Optional[str]
    confidence: str

class ReorderSuggestion(BaseModel):
    product_id: int
    product_name: str
    current_stock: int
    daily_consumption: float
    days_remaining: float
    suggested_reorder: int
