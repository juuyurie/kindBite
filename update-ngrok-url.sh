#!/bin/bash

# Script to update ngrok URL in your app configuration
# Usage: ./update-ngrok-url.sh [new-ngrok-url]

if [ -z "$1" ]; then
    echo "❌ Please provide the new ngrok URL"
    echo "Usage: ./update-ngrok-url.sh https://your-new-url.ngrok-free.app"
    exit 1
fi

NEW_URL="$1"

echo "🔄 Updating ngrok URL to: $NEW_URL"

# Update app.json
sed -i '' "s|https://[a-zA-Z0-9]*\.ngrok-free\.app|$NEW_URL|g" app.json

# Update ngrok config file
sed -i '' "s|https://[a-zA-Z0-9]*\.ngrok-free\.app|$NEW_URL|g" src/config/ngrokConfig.js

echo "✅ Ngrok URL updated in:"
echo "   - app.json"
echo "   - src/config/ngrokConfig.js"
echo ""
echo "🔄 Restart your app to pick up the new URL"
echo "   expo start --clear"
