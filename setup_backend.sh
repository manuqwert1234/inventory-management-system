#!/bin/bash

# Exit on error
set -e

echo "🚀 Starting backend setup..."
cd "$(dirname "$0")/backend"

# Create and activate virtual environment
echo "🔧 Setting up Python virtual environment..."
python3 -m venv venv
source venv/bin/activate

# Install dependencies
echo "📦 Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️ Creating .env file..."
    cat > .env <<EOL
DATABASE_URL=postgresql://postgres:postgres@localhost/inventory_db
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
EOL
fi

# Load environment variables
set -a
source .env
set +a

# Check if PostgreSQL is running
if ! pg_isready -h localhost -p 5432 >/dev/null 2>&1; then
    echo "⚠️  PostgreSQL is not running. Starting PostgreSQL..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        brew services start postgresql
    elif [[ -f /etc/init.d/postgresql ]]; then
        sudo service postgresql start
    else
        echo "❌ Could not start PostgreSQL. Please start it manually and run this script again."
        exit 1
    fi
fi

# Create database if it doesn't exist
if ! psql -lqt | cut -d \| -f 1 | grep -qw "inventory_db"; then
    echo "💾 Creating database..."
    createdb inventory_db
fi

# Generate mock data
echo "📊 Generating mock data..."
python -m tests.generate_mock_data

# Run tests
echo "🧪 Running backend tests..."
python -m pytest tests/test_api.py -v

echo "✅ Backend setup complete!"
echo "To start the backend server, run:"
echo "  cd backend && source venv/bin/activate && uvicorn app.main:app --reload"
