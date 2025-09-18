# Import all models here to make them available when importing from app.models
from .base import Base, TimestampMixin
from .models import Product, SalesTransaction, User

# This makes the models available when importing from app.models
__all__ = ["Base", "TimestampMixin", "Product", "SalesTransaction", "User"]
