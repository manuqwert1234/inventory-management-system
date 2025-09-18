#!/bin/bash

# Exit on error
set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check if a command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to run a command with status
run_command() {
    echo -e "${YELLOW}▶ $1${NC}"
    if ! eval "$2"; then
        echo -e "${RED}❌ Error: $1 failed${NC}"
        exit 1
    fi
    echo -e "${GREEN}✔ $1 completed successfully${NC}"
}

# Main execution
echo -e "${GREEN}🚀 Starting Inventory Management System Setup${NC}"

# Make setup scripts executable
chmod +x setup_backend.sh setup_frontend.sh

# 1. Setup Backend
run_command "Setting up backend..." "./setup_backend.sh"

# 2. Setup Frontend
run_command "Setting up frontend..." "./setup_frontend.sh"

# 3. Start Backend Server
echo -e "${YELLOW}🚀 Starting Backend Server...${NC}"
cd backend
source venv/bin/activate
uvicorn app.main:app --reload &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 5

# 4. Start Frontend Server
echo -e "${YELLOW}🌐 Starting Frontend Server...${NC}"
cd frontend
python -m http.server 8001 &
FRONTEND_PID=$!
cd ..

# 5. Run Tests
echo -e "${YELLOW}🧪 Running Tests...${NC}"

# Run backend tests
cd backend
run_command "Running backend tests..." "pytest tests/test_api.py -v"
cd ..

# Run frontend tests
cd frontend
run_command "Running frontend tests..." "npx playwright test tests/integration.test.js"
cd ..

# 6. Show success message
echo -e "${GREEN}🎉 Setup and testing completed successfully!${NC}"
echo -e "\n${GREEN}✅ Application is now running:${NC}"
echo -e "   - Frontend: ${GREEN}http://localhost:8001${NC}"
echo -e "   - Backend API: ${GREEN}http://localhost:8000${NC}"
echo -e "   - API Documentation: ${GREEN}http://localhost:8000/docs${NC}"
echo -e "\n${YELLOW}Press Ctrl+C to stop all servers${NC}"

# Function to clean up on exit
cleanup() {
    echo -e "\n${YELLOW}🛑 Stopping servers...${NC}"
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    exit 0
}

# Set up trap to catch Ctrl+C
trap cleanup INT

# Keep script running
wait
