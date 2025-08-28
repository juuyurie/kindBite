#!/bin/bash

echo "🚀 Starting KindBite AdvancedDP Backend"
echo "======================================="

# Check if we're in the right directory
if [ ! -d "../advancedDP" ]; then
    echo "❌ advancedDP directory not found!"
    echo "Please make sure you're in the KindBite project root directory"
    exit 1
fi

# Navigate to advancedDP directory
cd ../advancedDP

# Check if .env file exists
if [ ! -f ".env" ]; then
    echo "⚠️  .env file not found. Creating one with default values..."
    
    cat > .env << EOF
# Server Configuration
PORT=5000
NODE_ENV=development

# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/kindbite

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# Client URL for CORS
CLIENT_URL=http://localhost:3000
EOF
    
    echo "✅ .env file created with default values"
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies"
        exit 1
    fi
    echo "✅ Dependencies installed successfully"
fi

# Check if MongoDB is running
echo "🔍 Checking MongoDB status..."
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running"
    echo "   Starting MongoDB..."
    brew services start mongodb-community
    
    # Wait for MongoDB to start
    echo "⏳ Waiting for MongoDB to start..."
    sleep 5
else
    echo "✅ MongoDB is running"
fi

# Check if server.js exists
if [ ! -f "server.js" ]; then
    echo "❌ server.js not found in advancedDP directory"
    exit 1
fi

echo "🔧 Starting advancedDP backend server on port 5000..."
echo "📱 Your app should now be able to connect!"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
npm run dev
