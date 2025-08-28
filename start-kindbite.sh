#!/bin/bash

echo "🚀 Starting KindBite Application..."

# Check if MongoDB is running
echo "📊 Checking MongoDB connection..."
if ! pgrep -x "mongod" > /dev/null; then
    echo "⚠️  MongoDB is not running. Please start MongoDB first:"
    echo "   macOS: brew services start mongodb-community"
    echo "   Ubuntu: sudo systemctl start mongod"
    echo "   Or use MongoDB Atlas"
    exit 1
fi

# Check if .env file exists in backend
if [ ! -f "../advancedDP/.env" ]; then
    echo "⚠️  .env file not found in backend directory."
    echo "📝 Creating .env file..."
    cat > ../advancedDP/.env << EOF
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
    echo "✅ .env file created. Please review and update as needed."
fi

# Start backend server
echo "🔧 Starting backend server..."
cd ../advancedDP
npm install
npm run dev &
BACKEND_PID=$!

# Wait for backend to start
echo "⏳ Waiting for backend to start..."
sleep 5

# Start frontend server
echo "🎨 Starting frontend server..."
cd ../kindbite
npm start &
FRONTEND_PID=$!

echo "✅ KindBite is starting up!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend: http://localhost:5000"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for user to stop
wait

# Cleanup
echo "🛑 Stopping servers..."
kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
echo "✅ Servers stopped." 