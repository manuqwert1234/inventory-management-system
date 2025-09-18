import random
import math
from datetime import datetime, timedelta
import json
from faker import Faker
import sys
import os

# Add parent directory to path to import models
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from app.database import SessionLocal, engine
from app.models import Base, Product, SalesTransaction, User
from app.utils.security import get_password_hash

# Initialize Faker
fake = Faker()

def create_mock_products(db, count=80):
    """Generate mock products with varied popularity, prices, and stock levels"""
    categories = [
        "Electronics", "Clothing", "Food", "Books", "Home & Garden", "Toys", "Sports"
    ]
    suppliers = [
        "Acme Corp", "Globex", "Soylent", "Initech", "Umbrella Corp", "Wonka"
    ]

    products = []

    # Popularity distribution: few blockbusters, some popular, many normal, few niche
    num_blockbusters = max(3, int(count * 0.1))
    num_popular = max(6, int(count * 0.2))
    num_normal = max(20, int(count * 0.55))
    num_niche = max(6, count - (num_blockbusters + num_popular + num_normal))

    def generate_product(popularity: str) -> Product:
        base_cost = random.uniform(5, 500)
        # Adjust price bands by category to increase variety
        category = random.choice(categories)
        if category in {"Electronics", "Sports"}:
            base_cost *= random.uniform(1.2, 2.5)
        elif category in {"Food", "Books"}:
            base_cost *= random.uniform(0.6, 1.0)

        cost = round(min(max(base_cost, 2.0), 1500.0), 2)
        margin_multiplier = {
            "blockbuster": random.uniform(1.4, 2.2),
            "popular": random.uniform(1.3, 2.0),
            "normal": random.uniform(1.15, 1.8),
            "niche": random.uniform(1.1, 1.6),
        }[popularity]

        # Stock levels reflect popularity loosely
        stock = {
            "blockbuster": random.randint(80, 400),
            "popular": random.randint(60, 300),
            "normal": random.randint(20, 200),
            "niche": random.randint(5, 80),
        }[popularity]

        return Product(
            sku=f"SKU-{fake.unique.bothify('????-####').upper()}",
            name=f"{fake.unique.catch_phrase()} ({category})",
            description=fake.sentence(),
            supplier=random.choice(suppliers),
            quantity_on_hand=stock,
            cost_price=cost,
            selling_price=round(cost * margin_multiplier, 2),
        )

    for _ in range(num_blockbusters):
        products.append(generate_product("blockbuster"))
    for _ in range(num_popular):
        products.append(generate_product("popular"))
    for _ in range(num_normal):
        products.append(generate_product("normal"))
    for _ in range(num_niche):
        products.append(generate_product("niche"))

    db.bulk_save_objects(products)
    db.commit()
    return db.query(Product).all()

def create_mock_sales(db, days=90, base_daily_volume=280):
    """Generate mock sales data with seasonality, weekend spikes, and promotions."""
    products = db.query(Product).all()
    if not products:
        return []

    sales = []
    end_date = datetime.utcnow()
    start_date = end_date - timedelta(days=days)

    # Assign popularity weights (heavier for lower price and higher stock to simulate demand)
    weights = {}
    for p in products:
        price_factor = max(0.2, 1.8 - (float(p.selling_price) / 500.0))  # cheaper sells more
        stock_factor = 0.5 + min(1.5, (p.quantity_on_hand or 0) / 250.0)
        name_bonus = 1.2 if any(k in (p.name or "").lower() for k in ["pro", "max", "ultra", "plus"]) else 1.0
        weights[p.id] = max(0.05, price_factor * stock_factor * name_bonus)

    # Normalize weights
    total_w = sum(weights.values())
    for k in list(weights.keys()):
        weights[k] /= total_w

    # Choose a few products for promotions with time windows and boosts
    promo_candidates = random.sample([p.id for p in products], k=min(8, max(3, len(products)//10)))
    promos = {}
    for pid in promo_candidates:
        promo_start = start_date + timedelta(days=random.randint(5, max(6, days - 20)))
        promo_len = random.randint(4, 10)
        promo_end = min(end_date, promo_start + timedelta(days=promo_len))
        promos[pid] = (promo_start, promo_end, random.uniform(2.0, 4.0))

    current_date = start_date
    while current_date < end_date:
        # Seasonality: mild weekly and monthly cycles
        weekly_seasonality = 1.0 + 0.2 * math.sin(2 * math.pi * (current_date.weekday() / 7.0))
        monthly_seasonality = 1.0 + 0.15 * math.sin(2 * math.pi * ((current_date - start_date).days / 30.0))

        # Weekend spike
        weekend_multiplier = 1.4 if current_date.weekday() >= 5 else 1.0

        # Compute target volume for the day
        day_volume = int(base_daily_volume * weekly_seasonality * monthly_seasonality * weekend_multiplier)
        day_volume = max(60, day_volume)

        # Build a list of product ids weighted by popularity and any active promotions
        weighted_ids = []
        for p in products:
            w = weights[p.id]
            # Promo boost if within window
            if p.id in promos:
                start_p, end_p, boost = promos[p.id]
                if start_p <= current_date <= end_p:
                    w *= boost
            # Slight random noise per day
            w *= random.uniform(0.8, 1.2)
            # Convert to discrete tickets
            tickets = max(1, int(w * 100))
            weighted_ids.extend([p.id] * tickets)

        # Simulate sales events for the day
        for _ in range(day_volume):
            if not weighted_ids:
                break
            pid = random.choice(weighted_ids)
            product = next((x for x in products if x.id == pid), None)
            if product is None:
                continue

            if (product.quantity_on_hand or 0) <= 0:
                continue

            # Time during day
            sale_time = current_date + timedelta(
                hours=random.randint(9, 20), minutes=random.randint(0, 59), seconds=random.randint(0, 59)
            )

            # Quantity depends on price: cheaper items sell in multiples more often
            qty_cap = 5 if float(product.selling_price) < 50 else 3
            quantity = random.randint(1, min(qty_cap, max(1, product.quantity_on_hand)))

            # Ensure stock
            if quantity > (product.quantity_on_hand or 0):
                quantity = max(1, (product.quantity_on_hand or 1))

            # Create sale
            sale = SalesTransaction(
                product_id=product.id,
                quantity_sold=quantity,
                total_revenue=round(quantity * float(product.selling_price), 2),
                transaction_time=sale_time,
                created_at=sale_time,
                updated_at=sale_time,
            )
            sales.append(sale)
            product.quantity_on_hand = max(0, (product.quantity_on_hand or 0) - quantity)

        current_date += timedelta(days=1)

    # Persist changes
    db.bulk_save_objects(sales)
    db.commit()

    # Ensure a portion of products remain above low-stock threshold for variation
    products = db.query(Product).all()
    if products:
        # Restock roughly 30% of products to have 20-120 units
        to_restock = max(1, int(len(products) * 0.3))
        selection = random.sample(products, k=to_restock)
        for p in selection:
            if (p.quantity_on_hand or 0) < 20:
                p.quantity_on_hand = random.randint(20, 120)
                db.add(p)
        db.commit()

    return sales

def create_admin_user(db):
    """Create an admin user if not exists"""
    admin = db.query(User).filter(User.username == "admin").first()
    if not admin:
        admin = User(
            username="admin",
            email="admin@inventory.com",
            hashed_password=get_password_hash("admin123"),
            is_admin=True,
            full_name="System Administrator"
        )
        db.add(admin)
        db.commit()
    return admin

def clear_existing_data(db):
    """SQLite-safe cleanup: remove sales and products; keep users if desired."""
    # Delete children first
    db.query(SalesTransaction).delete()
    db.query(Product).delete()
    db.commit()

def main():
    print("Generating mock data...")
    
    # Initialize database
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    
    try:
        # Clean out existing product/sales data for a fresh dataset
        clear_existing_data(db)
        # Create admin user
        admin = create_admin_user(db)
        print(f"Admin user created/updated: {admin.username}")
        
        # Generate products
        print("Generating products...")
        products = create_mock_products(db, count=100)
        print(f"Generated {len(products)} products")
        
        # Generate sales
        print("Generating sales data (this may take a minute)...")
        sales = create_mock_sales(db, days=90, base_daily_volume=220)
        print(f"Generated {len(sales)} sales transactions")
        
        print("\nMock data generation complete!")
        print(f"Admin login: username=admin, password=admin123")
        
    except Exception as e:
        print(f"Error generating mock data: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
