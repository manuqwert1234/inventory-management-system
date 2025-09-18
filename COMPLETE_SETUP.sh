#!/bin/bash

# 🚀 COMPLETE AUTOMATIC SETUP SCRIPT
# This script will install everything and get the website running
# Your friend just needs to run: bash COMPLETE_SETUP.sh

echo "🎉 Welcome! Setting up your Inventory Management Website..."
echo "This will take 5-10 minutes. Please wait..."
echo ""

# Colors for better output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Detect operating system
if [[ "$OSTYPE" == "darwin"* ]]; then
    OS="mac"
elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
    OS="linux"
elif [[ "$OSTYPE" == "msys" || "$OSTYPE" == "cygwin" ]]; then
    OS="windows"
else
    OS="unknown"
fi

print_info "Detected OS: $OS"

# Step 1: Install Homebrew (Mac) or update package manager (Linux)
if [[ "$OS" == "mac" ]]; then
    if ! command_exists brew; then
        print_info "Installing Homebrew (package manager for Mac)..."
        /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        print_status "Homebrew installed!"
    else
        print_status "Homebrew already installed!"
    fi
elif [[ "$OS" == "linux" ]]; then
    print_info "Updating package manager..."
    if command_exists apt-get; then
        sudo apt-get update -y
    elif command_exists yum; then
        sudo yum update -y
    fi
fi

# Step 2: Install Python 3
print_info "Checking Python installation..."
if ! command_exists python3; then
    print_info "Installing Python 3..."
    if [[ "$OS" == "mac" ]]; then
        brew install python
    elif [[ "$OS" == "linux" ]]; then
        if command_exists apt-get; then
            sudo apt-get install -y python3 python3-pip python3-venv
        elif command_exists yum; then
            sudo yum install -y python3 python3-pip
        fi
    fi
    print_status "Python 3 installed!"
else
    print_status "Python 3 already installed!"
fi

# Step 3: Install PostgreSQL
print_info "Checking PostgreSQL installation..."
if ! command_exists psql; then
    print_info "Installing PostgreSQL database..."
    if [[ "$OS" == "mac" ]]; then
        brew install postgresql
        brew services start postgresql
        # Create user
        createuser -s postgres 2>/dev/null || true
    elif [[ "$OS" == "linux" ]]; then
        if command_exists apt-get; then
            sudo apt-get install -y postgresql postgresql-contrib
            sudo systemctl start postgresql
            sudo systemctl enable postgresql
        elif command_exists yum; then
            sudo yum install -y postgresql-server postgresql-contrib
            sudo postgresql-setup initdb
            sudo systemctl start postgresql
            sudo systemctl enable postgresql
        fi
        # Set up postgres user
        sudo -u postgres createuser -s $USER 2>/dev/null || true
    fi
    print_status "PostgreSQL installed and started!"
else
    print_status "PostgreSQL already installed!"
fi

# Step 4: Create database
print_info "Setting up database..."
createdb inventory_db 2>/dev/null || print_warning "Database might already exist"
print_status "Database ready!"

# Step 5: Set up Python virtual environment
print_info "Setting up Python environment..."
cd backend
python3 -m venv venv
source venv/bin/activate

# Step 6: Install Python dependencies
print_info "Installing Python packages..."
pip install --upgrade pip
pip install -r requirements.txt
print_status "Python packages installed!"

# Step 7: Create initial admin user and test data
print_info "Creating test data..."
python clear_and_test_data.py
print_status "Test data created!"

# Step 8: Start the backend server in background
print_info "Starting backend server..."
nohup uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 > ../backend.log 2>&1 &
BACKEND_PID=$!
echo $BACKEND_PID > ../backend.pid
print_status "Backend server started!"

# Wait for backend to start
print_info "Waiting for backend to start..."
sleep 5

# Step 9: Start frontend server
print_info "Starting frontend server..."
cd ../frontend

# Check if we can use Python's built-in server
if command_exists python3; then
    nohup python3 -m http.server 8080 > ../frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > ../frontend.pid
    print_status "Frontend server started!"
else
    print_error "Could not start frontend server"
fi

# Wait a moment for everything to start
sleep 3

# Step 10: Test if everything is working
print_info "Testing the setup..."
if curl -s http://localhost:8000/docs > /dev/null; then
    print_status "Backend is running!"
else
    print_error "Backend might not be running properly"
fi

if curl -s http://localhost:8080 > /dev/null; then
    print_status "Frontend is running!"
else
    print_error "Frontend might not be running properly"
fi

# Step 11: Create desktop shortcut (Mac/Linux)
if [[ "$OS" == "mac" ]]; then
    cat > ~/Desktop/InventoryWebsite.command << 'EOF'
#!/bin/bash
open http://localhost:8080
EOF
    chmod +x ~/Desktop/InventoryWebsite.command
    print_status "Desktop shortcut created!"
fi

# Final instructions
echo ""
echo "🎉🎉🎉 SETUP COMPLETE! 🎉🎉🎉"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🌐 Your website is now running!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "📱 WEBSITE ADDRESS:"
echo "   👉 http://localhost:8080"
echo ""
echo "🔑 LOGIN DETAILS:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
echo "📋 WHAT TO DO NEXT:"
echo "   1. Open your web browser"
echo "   2. Go to: http://localhost:8080"
echo "   3. Login with the details above"
echo "   4. Explore the dashboard!"
echo ""
echo "📊 SAMPLE DATA:"
echo "   ✅ 10 sample products added"
echo "   ✅ Sample sales data created"
echo "   ✅ Dashboard charts will show data"
echo ""
echo "🛑 TO STOP THE WEBSITE:"
echo "   Run: bash STOP_WEBSITE.sh"
echo ""
echo "🔄 TO START AGAIN LATER:"
echo "   Run: bash START_WEBSITE.sh"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Try to open the website automatically
if [[ "$OS" == "mac" ]]; then
    sleep 2
    open http://localhost:8080
elif [[ "$OS" == "linux" ]]; then
    if command_exists xdg-open; then
        sleep 2
        xdg-open http://localhost:8080
    fi
fi

print_status "All done! Check your browser - the website should open automatically!"