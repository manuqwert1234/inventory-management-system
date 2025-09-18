"""
Script to generate and load mock data into the database.
Run with: python -m scripts.generate_mock_data
"""
import random
import logging
from datetime import datetime, timedelta
from faker import Faker
from sqlalchemy.orm import Session
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from pathlib import Path
import sys

# Add the parent directory to the path so we can import our models
sys.path.append(str(Path(__file__).parent.parent))

from app.models import Product, SalesTransaction, User
from app.database import Base, get_db
from app.security import get_password_hash

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Faker
fake = Faker()

# Database connection
SQLALCHEMY_DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/inventory_db"
engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def create_admin_user(db: Session):
    """Create an admin user if it doesn't exist"""
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin_user = User(
            username="admin",
            email="admin@example.com",
            hashed_password=get_password_hash("admin"),
            full_name="Admin User",
            is_admin=True
        )
        db.add(admin_user)
        db.commit()
        logger.info("Created admin user")


def create_products(db: Session, count: int = 20):
    """Generate mock products"""
    categories = ["Electronics", "Clothing", "Home & Garden", "Books", "Toys"]
    suppliers = ["TechCorp", "FashionPlus", "HomeGoods", "BookWorld", "ToyMaster"]
    
    for _ in range(count):
        product = Product(
            sku=f"SKU-{fake.unique.bothify('????-########')}",
            name=f"{fake.word().capitalize()} {random.choice(categories).lower()}",
            description=fake.sentence(),
            quantity_on_hand=random.randint(0, 500),
            cost_price=round(random.uniform(5, 1000), 2),
            selling_price=round(random.uniform(10, 1500), 2),
            supplier=random.choice(suppliers)
        )
        db.add(product)
    db.commit()
    logger.info(f"Created {count} products")
    return db.query(Product).all()

def create_sales(db: Session, products, count: int = 100):
    """Generate mock sales transactions"""
    users = db.query(User).all()
    if not users:
        logger.warning("No users found. Creating an admin user first.")
        create_admin_user(db)
        users = db.query(User).all()
    
    for _ in range(count):
        product = random.choice(products)
        quantity = random.randint(1, min(10, product.quantity_on_hand or 1))
        total_revenue = quantity * product.selling_price
        
        # Generate a random date within the last 90 days
        sale_date = datetime.utcnow() - timedelta(days=random.randint(0, 90))
        
        sale = SalesTransaction(
            product_id=product.id,
            quantity_sold=quantity,
            total_revenue=total_revenue,
            transaction_time=sale_date,
            user_id=random.choice(users).id if users else None
        )
        
        # Update product quantity
        product.quantity_on_hand = max(0, (product.quantity_on_hand or 0) - quantity)
        
        db.add(sale)
        db.add(product)
    
    db.commit()
    logger.info(f"Created {count} sales transactions")

def create_test_users(db: Session, count: int = 5):
    """Generate test users"""
    for _ in range(count):
        first_name = fake.first_name()
        last_name = fake.last_name()
        username = f"{first_name.lower()}.{last_name.lower()}"
        
        user = User(
            username=username,
            email=fake.email(),
            hashed_password=get_password_hash("password123"),
            full_name=f"{first_name} {last_name}",
            is_active=True,
            is_admin=False
        )
        db.add(user)
    db.commit()
    logger.info(f"Created {count} test users")

def main():
    """Main function to generate mock data"""
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Create admin user if it doesn't exist
        create_admin_user(db)
        
        # Create test users
        create_test_users(db, count=5)
        
        # Create products
        products = create_products(db, count=20)
        
        # Create sales transactions
        create_sales(db, products, count=100)
        
        # Ensure at least 5 products have stock left for frontend charts
        for product in products[:5]:
            product.quantity_on_hand = random.randint(10, 100)
            db.add(product)
        db.commit()
        logger.info("Ensured some products have nonzero stock for demo purposes.")
        
        logger.info("✅ Mock data generation completed successfully!")
        
    except Exception as e:
        db.rollback()
        logger.error(f"❌ Error generating mock data: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    main()
