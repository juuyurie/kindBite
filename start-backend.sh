#!/bin/bash

echo "🚀 Starting KindBite AdvancedDP Backend"
echo "======================================"

# Check if advancedDP directory exists
if [ ! -d "../advancedDP" ]; then
    echo "❌ advancedDP directory not found!"
    echo "Please make sure you're in the KindBite project root directory"
    echo "and advancedDP is in the parent directory"
    exit 1
fi

# Navigate to advancedDP directory
cd ../advancedDP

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

# Check if server.js exists
if [ ! -f "server.js" ]; then
    echo "❌ server.js not found in advancedDP directory"
    exit 1
fi

echo "🔧 Starting advancedDP backend server on port 5001..."
echo "📱 Your app should now be able to connect via ngrok!"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Start the server
npm run dev
