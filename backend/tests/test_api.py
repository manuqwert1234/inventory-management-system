import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.main import app
from app.database import Base, get_db
from app.models import User, Product, SalesTransaction
from app.utils.security import get_password_hash
from datetime import datetime, timedelta

# Test database setup
SQLALCHEMY_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Create test database
Base.metadata.create_all(bind=engine)

def override_get_db():
    try:
        db = TestingSessionLocal()
        yield db
    finally:
        db.close()

# Override the database dependency
app.dependency_overrides[get_db] = override_get_db

# Test client
client = TestClient(app=app)

# Test data
TEST_USER = {
    "username": "testuser",
    "password": "testpass123",
    "email": "test@example.com"
}

# Fixtures
@pytest.fixture(scope="function")
def test_db():
    # Create the database and tables
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    
    # Create test user
    hashed_password = get_password_hash("testpass123")
    db_user = User(
        username="testuser",
        email="test@example.com",
        hashed_password=hashed_password,
        is_admin=True
    )
    db.add(db_user)
    
    # Create test products
    products = []
    for i in range(5):
        product = Product(
            sku=f"TEST{i}",
            name=f"Test Product {i}",
            description=f"Test Description {i}",
            quantity_on_hand=100,
            cost_price=10.0,
            selling_price=19.99,
            supplier="Test Supplier"
        )
        products.append(product)
    db.add_all(products)
    db.commit()  # Commit to get IDs
    
    # Create test sales
    for i, product in enumerate(products):
        sale = SalesTransaction(
            product_id=product.id,
            quantity_sold=5,
            total_revenue=5 * product.selling_price,
            transaction_time=datetime.utcnow() - timedelta(days=i)
        )
        db.add(sale)
    
    db.commit()
    
    yield db
    
    # Clean up
    db.close()
    Base.metadata.drop_all(bind=engine)

# Authentication tests
def test_login_success(test_db):
    response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "testpass123"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    assert response.status_code == 200
    assert "access_token" in response.json()
    assert "token_type" in response.json()

def test_login_invalid_credentials():
    response = client.post(
        "/api/auth/token",
        data={"username": "wronguser", "password": "wrongpass"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    assert response.status_code == 400

# Product tests
def test_get_products(test_db):
    # Get auth token
    auth_response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "testpass123"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    token = auth_response.json()["access_token"]
    
    # Test get products
    response = client.get(
        "/api/products/",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert response.status_code == 200
    assert len(response.json()) == 5

def test_create_product(test_db):
    # Get auth token
    auth_response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "testpass123"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    token = auth_response.json()["access_token"]
    
    # Test create product
    product_data = {
        "sku": "NEW001",
        "name": "New Test Product",
        "description": "A new test product",
        "quantity_on_hand": 50,
        "cost_price": 15.99,
        "selling_price": 29.99,
        "supplier": "Test Supplier"
    }
    
    response = client.post(
        "/api/products/",
        json=product_data,
        headers={"Authorization": f"Bearer {token}"}
    )
    
    assert response.status_code == 200
    assert response.json()["name"] == "New Test Product"

# Sales tests
def test_record_sale(test_db):
    # Get auth token
    auth_response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "testpass123"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    token = auth_response.json()["access_token"]
    
    # Get a product ID
    products_response = client.get(
        "/api/products/",
        headers={"Authorization": f"Bearer {token}"}
    )
    product_id = products_response.json()[0]["id"]
    
    # Test record sale
    sale_data = {
        "product_id": product_id,
        "quantity_sold": 2,
        "total_revenue": 39.98
    }
    
    response = client.post(
        "/api/sales/",
        json=sale_data,
        headers={"Authorization": f"Bearer {token}"}
    )
    
    assert response.status_code == 200
    assert response.json()["quantity_sold"] == 2

# Dashboard tests
def test_dashboard_kpis(test_db):
    # Get auth token
    auth_response = client.post(
        "/api/auth/token",
        data={"username": "testuser", "password": "testpass123"},
        headers={"content-type": "application/x-www-form-urlencoded"}
    )
    token = auth_response.json()["access_token"]
    
    # Test get KPIs
    response = client.get(
        "/api/dashboard/kpi",
        headers={"Authorization": f"Bearer {token}"}
    )
    
    assert response.status_code == 200
    data = response.json()
    assert "total_products" in data
    assert "total_inventory_value" in data
    assert "total_sales" in data
    assert "revenue_30days" in data

# Run tests
if __name__ == "__main__":
    pytest.main(["-v"])
