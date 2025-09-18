#!/bin/bash

# Exit on error
set -e

echo "🚀 Starting frontend setup..."
cd "$(dirname "$0")/frontend"

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
if ! command -v npm &> /dev/null; then
    echo "❌ Node.js and npm are required but not installed. Please install them first."
    echo "   Download from: https://nodejs.org/"
    exit 1
fi

npm install

# Install Playwright for end-to-end testing
echo "🔧 Setting up Playwright for testing..."
npx playwright install

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️ Creating .env file..."
    cat > .env <<EOL
VITE_API_BASE_URL=http://localhost:8000
EOL
fi

echo "✅ Frontend setup complete!"
echo "To start the frontend development server, run:"
echo "  cd frontend && python -m http.server 8001"
echo "Then open http://localhost:8001 in your browser"
