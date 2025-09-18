from sqlalchemy import Column, Integer, String, ForeignKey, Numeric, Text, DateTime, Boolean
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .base import Base, TimestampMixin

class Product(Base, TimestampMixin):
    __tablename__ = 'products'
    
    id = Column(Integer, primary_key=True, index=True)
    sku = Column(String(100), unique=True, nullable=False)
    name = Column(String(255), nullable=False)
    description = Column(Text)
    quantity_on_hand = Column(Integer, nullable=False, default=0)
    cost_price = Column(Numeric(10, 2), nullable=False)
    selling_price = Column(Numeric(10, 2), nullable=False)
    supplier = Column(String(255))
    
    sales = relationship("SalesTransaction", back_populates="product")

class SalesTransaction(Base, TimestampMixin):
    __tablename__ = 'sales_transactions'
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey('products.id'), nullable=False)
    quantity_sold = Column(Integer, nullable=False)
    transaction_time = Column(DateTime(timezone=True), server_default=func.now())
    total_revenue = Column(Numeric(10, 2))
    
    product = relationship("Product", back_populates="sales")
    user_id = Column(Integer, ForeignKey('users.id'), nullable=True)
    user = relationship("User", back_populates="sales")

class User(Base, TimestampMixin):
    __tablename__ = 'users'
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    email = Column(String(255), unique=True, nullable=True)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    is_active = Column(Boolean, default=True)
    is_admin = Column(Boolean, default=False)
    
    # Relationships
    sales = relationship("SalesTransaction", back_populates="user")
