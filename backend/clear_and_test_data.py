#!/usr/bin/env python3
"""
Script to clear all data and create 10 fresh test items for comprehensive testing
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta
from decimal import Decimal
import random

# Add the parent directory to the path so we can import our models
sys.path.append(str(Path(__file__).parent))

from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

from app.models import Base, Product, SalesTransaction, User
from app.security import get_password_hash

# Database connection
SQLALCHEMY_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/inventory_db"
engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def clear_all_data(db):
    """Clear all data from the database"""
    print("🗑️  Clearing all existing data...")
    
    # Delete in proper order due to foreign key constraints
    db.execute(text("DELETE FROM sales_transactions"))
    db.execute(text("DELETE FROM products"))
    db.execute(text("DELETE FROM users"))
    
    # Reset sequences
    db.execute(text("ALTER SEQUENCE sales_transactions_id_seq RESTART WITH 1"))
    db.execute(text("ALTER SEQUENCE products_id_seq RESTART WITH 1"))
    db.execute(text("ALTER SEQUENCE users_id_seq RESTART WITH 1"))
    
    db.commit()
    print("✅ All data cleared successfully!")

def create_admin_user(db):
    """Create admin user"""
    print("👤 Creating admin user...")
    admin = User(
        username="admin",
        email="admin@example.com",
        hashed_password=get_password_hash("admin123"),
        full_name="Admin User",
        is_admin=True
    )
    db.add(admin)
    db.commit()
    db.refresh(admin)
    print(f"✅ Admin user created: {admin.username}")
    return admin

def create_test_products(db):
    """Create 10 test products with realistic data"""
    print("📦 Creating 10 test products...")
    
    products_data = [
        {"sku": "LAPTOP001", "name": "Gaming Laptop", "description": "High-performance gaming laptop", "quantity": 25, "cost": 800.00, "selling": 1200.00, "supplier": "TechCorp"},
        {"sku": "PHONE001", "name": "Smartphone Pro", "description": "Latest flagship smartphone", "quantity": 50, "cost": 400.00, "selling": 699.99, "supplier": "MobileTech"},
        {"sku": "TABLET001", "name": "Tablet HD", "description": "10-inch high-definition tablet", "quantity": 30, "cost": 200.00, "selling": 349.99, "supplier": "TabletCo"},
        {"sku": "MOUSE001", "name": "Wireless Mouse", "description": "Ergonomic wireless mouse", "quantity": 100, "cost": 15.00, "selling": 29.99, "supplier": "AccessoriesPlus"},
        {"sku": "KEYBOARD001", "name": "Mechanical Keyboard", "description": "RGB mechanical gaming keyboard", "quantity": 40, "cost": 60.00, "selling": 99.99, "supplier": "GamerGear"},
        {"sku": "MONITOR001", "name": "4K Monitor", "description": "27-inch 4K display monitor", "quantity": 20, "cost": 300.00, "selling": 499.99, "supplier": "DisplayTech"},
        {"sku": "HEADSET001", "name": "Gaming Headset", "description": "Surround sound gaming headset", "quantity": 35, "cost": 45.00, "selling": 79.99, "supplier": "AudioMax"},
        {"sku": "WEBCAM001", "name": "HD Webcam", "description": "1080p HD webcam for streaming", "quantity": 60, "cost": 25.00, "selling": 49.99, "supplier": "StreamTech"},
        {"sku": "SPEAKER001", "name": "Bluetooth Speaker", "description": "Portable wireless speaker", "quantity": 45, "cost": 35.00, "selling": 69.99, "supplier": "SoundWave"},
        {"sku": "CABLE001", "name": "USB-C Cable", "description": "Fast charging USB-C cable", "quantity": 200, "cost": 5.00, "selling": 12.99, "supplier": "CableCo"}
    ]
    
    products = []
    for data in products_data:
        product = Product(
            sku=data["sku"],
            name=data["name"],
            description=data["description"],
            quantity_on_hand=data["quantity"],
            cost_price=Decimal(str(data["cost"])),
            selling_price=Decimal(str(data["selling"])),
            supplier=data["supplier"]
        )
        products.append(product)
        db.add(product)
    
    db.commit()
    
    # Refresh to get IDs
    for product in products:
        db.refresh(product)
    
    print(f"✅ Created {len(products)} products")
    return products

def create_test_sales(db, products, admin_user):
    """Create realistic sales transactions"""
    print("💰 Creating sales transactions...")
    
    sales = []
    base_date = datetime.now() - timedelta(days=30)
    
    # Create various sales over the past 30 days
    for i in range(50):  # 50 sales transactions
        product = random.choice(products)
        
        # Random quantity (1-5 for most items, but more for cheaper items)
        if product.cost_price < Decimal('20'):
            max_qty = min(10, product.quantity_on_hand // 2)
        else:
            max_qty = min(3, product.quantity_on_hand // 3)
        
        if max_qty <= 0:
            continue
            
        quantity = random.randint(1, max_qty)
        
        # Calculate revenue (keep it reasonable to avoid overflow)
        revenue = quantity * product.selling_price
        
        # Random date within last 30 days
        sale_date = base_date + timedelta(days=random.randint(0, 30))
        
        sale = SalesTransaction(
            product_id=product.id,
            quantity_sold=quantity,
            total_revenue=revenue,
            user_id=admin_user.id,
            transaction_time=sale_date,
            created_at=sale_date,
            updated_at=sale_date
        )
        
        sales.append(sale)
        db.add(sale)
        
        # Update product inventory
        product.quantity_on_hand -= quantity
    
    db.commit()
    print(f"✅ Created {len(sales)} sales transactions")
    return sales

def main():
    """Main function to clear data and create test items"""
    print("🚀 Starting database cleanup and test data creation...")
    
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Step 1: Clear all existing data
        clear_all_data(db)
        
        # Step 2: Create admin user
        admin_user = create_admin_user(db)
        
        # Step 3: Create 10 test products
        products = create_test_products(db)
        
        # Step 4: Create sales transactions
        sales = create_test_sales(db, products, admin_user)
        
        print("\n" + "="*60)
        print("🎉 DATABASE RESET COMPLETE!")
        print("="*60)
        print(f"✅ Admin User: admin / admin123")
        print(f"✅ Products: {len(products)} items")
        print(f"✅ Sales: {len(sales)} transactions")
        print("✅ Ready for comprehensive testing!")
        print("="*60)
        
    except Exception as e:
        db.rollback()
        print(f"❌ Error: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    main()