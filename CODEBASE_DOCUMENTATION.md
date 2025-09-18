# Inventory & Sales Management System - Complete Codebase Documentation

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [File Structure](#file-structure)
4. [Database Schema](#database-schema)
5. [API Endpoints](#api-endpoints)
6. [Frontend Structure](#frontend-structure)
7. [Setup Instructions](#setup-instructions)
8. [Key Features](#key-features)
9. [Development Workflow](#development-workflow)
10. [Troubleshooting](#troubleshooting)

---

## 📊 Project Overview

**Inventory & Sales Management System** is a full-stack web application for managing products, tracking sales, and viewing business analytics.

### Tech Stack
- **Backend**: FastAPI (Python), PostgreSQL, SQLAlchemy ORM
- **Frontend**: Vanilla JavaScript, HTML5, CSS3, Chart.js
- **Authentication**: JWT tokens with bcrypt password hashing
- **Database**: PostgreSQL with SQLAlchemy models

### Main Features
- Product inventory management (CRUD operations)
- Sales transaction recording
- Dashboard with KPIs and analytics
- Predictive analytics for stock depletion
- User authentication and authorization
- Real-time data visualization

---

## 🏗️ Architecture

```
Frontend (JavaScript/HTML/CSS)
    ↓ HTTP Requests
Backend API (FastAPI)
    ↓ SQLAlchemy ORM
PostgreSQL Database
```

### Communication Flow
1. **Frontend** makes HTTP requests to backend API endpoints
2. **Backend** processes requests, validates data, and interacts with database
3. **Database** stores/retrieves data via SQLAlchemy ORM
4. **Backend** returns JSON responses to frontend
5. **Frontend** updates UI with received data

---

## 📁 File Structure

```
CLOUD PROJECT/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                    # FastAPI app entry point
│   │   ├── database.py                # Database connection & session
│   │   ├── security.py                # Authentication utilities (DEPRECATED)
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   ├── base.py               # Base model classes
│   │   │   └── models.py             # Product, User, SalesTransaction models
│   │   ├── schemas/
│   │   │   ├── product.py            # Pydantic schemas for products
│   │   │   └── user.py               # Pydantic schemas for users
│   │   ├── utils/
│   │   │   └── security.py           # JWT & password utilities (ACTIVE)
│   │   ├── api/
│   │   │   ├── routers/
│   │   │   │   ├── auth.py           # Authentication endpoints
│   │   │   │   ├── dashboard.py      # Dashboard/analytics endpoints
│   │   │   │   ├── predict.py        # Prediction endpoints
│   │   │   │   ├── products.py       # Product CRUD endpoints
│   │   │   │   └── sales.py          # Sales endpoints
│   │   │   └── dependencies.py       # Dependency injection
│   │   └── routers/                  # Alternative router structure
│   │       ├── auth.py
│   │       ├── dashboard.py
│   │       ├── predict.py
│   │       ├── products.py
│   │       └── sales.py
│   ├── scripts/
│   │   └── generate_mock_data.py     # Generate test data
│   ├── tests/
│   │   ├── generate_mock_data.py
│   │   └── test_api.py
│   ├── clear_and_test_data.py        # Clear DB & create test data
│   ├── comprehensive_test.py         # Full API testing
│   ├── requirements.txt              # Python dependencies
│   └── venv/                         # Python virtual environment
├── frontend/
│   ├── index.html                    # Login page
│   ├── dashboard.html                # Main dashboard
│   ├── inventory.html                # Product management
│   ├── sales.html                    # Sales recording
│   ├── reports.html                  # Analytics & reports
│   ├── css/
│   │   └── styles.css               # Main stylesheet
│   ├── js/
│   │   ├── api.js                   # API service layer
│   │   ├── app.js                   # Main app logic
│   │   ├── auth.js                  # Authentication logic
│   │   ├── dashboard.js             # Dashboard functionality
│   │   ├── inventory.js             # Inventory management
│   │   ├── predictions.js           # Prediction features
│   │   ├── reports.js               # Reports & analytics
│   │   ├── sales.js                 # Sales recording
│   │   └── utils.js                 # Utility functions
│   └── tests/
│       └── integration.test.js      # Frontend tests
├── run_all.sh                       # Start both backend & frontend
├── setup_backend.sh                 # Backend setup script
└── setup_frontend.sh                # Frontend setup script
```

---

## 🗄️ Database Schema

### Tables & Relationships

```sql
-- Users table
users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
)

-- Products table
products (
    id SERIAL PRIMARY KEY,
    sku VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    quantity_on_hand INTEGER NOT NULL DEFAULT 0,
    cost_price NUMERIC(10,2) NOT NULL,
    selling_price NUMERIC(10,2) NOT NULL,
    supplier VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
)

-- Sales transactions table
sales_transactions (
    id SERIAL PRIMARY KEY,
    product_id INTEGER REFERENCES products(id),
    user_id INTEGER REFERENCES users(id),
    quantity_sold INTEGER NOT NULL,
    total_revenue NUMERIC(10,2),
    transaction_time TIMESTAMP DEFAULT NOW(),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
)
```

### Relationships
- **Product** → **SalesTransaction** (One-to-Many)
- **User** → **SalesTransaction** (One-to-Many)

---

## 🛠️ API Endpoints

### Authentication (`/api/auth/`)
- `POST /login` - User login, returns JWT token
- `POST /users/` - Create new user (registration)
- `GET /users/me/` - Get current user info

### Products (`/api/products/`)
- `GET /` - List all products
- `POST /` - Create new product
- `GET /{product_id}` - Get specific product
- `PUT /{product_id}` - Update product
- `DELETE /{product_id}` - Delete product

### Sales (`/api/sales/`)
- `POST /record` - Record a new sale
- `GET /summary` - Get sales summary
- `GET /top-selling` - Get top selling products
- `GET /over-time` - Get sales data over time

### Dashboard (`/api/dashboard/`)
- `GET /summary` - Get KPI summary (total products, inventory value, revenue, low stock)
- `GET /top_selling_products` - Top selling products (90 days)
- `GET /sales_over_time` - Sales trends over time
- `GET /low_stock_products` - Products with low stock

### Predictions (`/api/predict/`)
- `GET /depletion/{product_id}` - Predict when product will run out
- `GET /low-stock-forecast` - Forecast for all low-stock items

---

## 🖥️ Frontend Structure

### Pages
1. **index.html** - Login page
2. **dashboard.html** - Main dashboard with KPIs and charts
3. **inventory.html** - Product management (CRUD)
4. **sales.html** - Record sales transactions
5. **reports.html** - Advanced analytics and reports

### JavaScript Modules

#### `api.js` - API Service Layer
```javascript
class ApiService {
    // Handles all HTTP requests to backend
    // Methods: login(), getProducts(), recordSale(), etc.
}
```

#### `auth.js` - Authentication
- Login/logout functionality
- Token management
- Session handling

#### `dashboard.js` - Dashboard Logic
- KPI cards updates
- Chart rendering (Chart.js)
- Real-time data refresh

#### `inventory.js` - Product Management
- Product CRUD operations
- Form validation
- Table display and search

#### `sales.js` - Sales Recording
- Sale form handling
- Product selection
- Inventory updates

#### `reports.js` - Analytics & Reports
- Advanced charts and visualizations
- Data filtering and export
- Prediction displays

---

## ⚙️ Setup Instructions

### Prerequisites
- Python 3.8+
- Node.js (for frontend development)
- PostgreSQL database
- Git

### Quick Setup
```bash
# Clone the repository
git clone <repository-url>
cd "CLOUD PROJECT"

# Setup backend
chmod +x setup_backend.sh
./setup_backend.sh

# Setup frontend
chmod +x setup_frontend.sh
./setup_frontend.sh

# Start both services
chmod +x run_all.sh
./run_all.sh
```

### Manual Setup

#### Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt

# Setup database (PostgreSQL)
createdb inventory_db

# Run the application
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend Setup
```bash
cd frontend
# Open index.html in a web browser or use a local server
python -m http.server 8080  # Simple HTTP server
# Or use Live Server extension in VS Code
```

### Database Initialization
```bash
# Create test data
python clear_and_test_data.py

# Or generate mock data
python -m scripts.generate_mock_data
```

---

## ✨ Key Features

### 1. **Product Management**
- Add, edit, delete products
- Track inventory levels
- Manage suppliers and pricing

### 2. **Sales Tracking**
- Record sales transactions
- Automatic inventory updates
- Sales history and reporting

### 3. **Dashboard Analytics**
- Real-time KPIs
- Sales trends visualization
- Top selling products
- Low stock alerts

### 4. **Predictive Analytics**
- Stock depletion predictions
- Reorder recommendations
- Demand forecasting

### 5. **User Management**
- JWT-based authentication
- Role-based access (admin/user)
- Secure password hashing

---

## 🔄 Development Workflow

### Adding New Features

1. **Backend Changes**
   - Add new models in `app/models/models.py`
   - Create Pydantic schemas in `app/schemas/`
   - Add API endpoints in `app/api/routers/`
   - Update dependencies in `app/api/dependencies.py`

2. **Frontend Changes**
   - Add new API calls in `js/api.js`
   - Create new page functionality in respective JS files
   - Update HTML templates
   - Add new styles in `css/styles.css`

3. **Database Changes**
   - Update models in `app/models/models.py`
   - Create migration scripts if needed
   - Update test data generation scripts

### Testing
```bash
# Backend tests
cd backend
python -m pytest tests/

# API testing
python comprehensive_test.py

# Frontend tests
cd frontend
# Open tests/integration.test.js in browser
```

---

## 🐛 Troubleshooting

### Common Issues

#### 1. **Database Connection Error**
```
Solution: Check PostgreSQL is running and database exists
createdb inventory_db
```

#### 2. **CORS Errors**
```
Solution: Backend CORS is configured for localhost:8080
Update CORS origins in app/main.py if needed
```

#### 3. **Authentication Issues**
```
Solution: Check JWT token in localStorage
Clear browser storage and login again
```

#### 4. **Empty Dashboard**
```
Solution: Generate test data
python clear_and_test_data.py
```

#### 5. **Import Errors**
```
Solution: Ensure virtual environment is activated
source venv/bin/activate
pip install -r requirements.txt
```

### Debug Mode
- Backend: Set `DEBUG=True` in environment
- Frontend: Open browser dev tools for console errors

---

## 🔐 Security Considerations

### Current Implementation
- JWT tokens for authentication
- bcrypt password hashing
- CORS protection
- SQL injection protection via SQLAlchemy ORM

### Recommendations for Production
- Use environment variables for secrets
- Implement rate limiting
- Add HTTPS/SSL
- Set up proper logging
- Add input validation
- Implement refresh tokens

---

## 📈 Performance Notes

### Database
- Indexes on frequently queried columns (id, sku, username)
- Connection pooling via SQLAlchemy

### Frontend
- Lazy loading of charts
- API response caching
- Debounced search inputs

---

## 🚀 Deployment

### Backend
```bash
# Using uvicorn
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Using gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker
```

### Frontend
- Serve static files via nginx, Apache, or CDN
- Configure API base URL for production

---

## 📞 Support & Maintenance

### Key Files to Monitor
- `backend/app/main.py` - Application entry point
- `frontend/js/api.js` - API communication layer
- `backend/app/models/models.py` - Database models
- `backend/requirements.txt` - Dependencies

### Backup Strategy
- Regular database backups
- Version control for code changes
- Environment configuration backups

---

**This documentation covers the complete codebase structure and functionality. Share this with any developer who needs to understand, maintain, or extend the system.**