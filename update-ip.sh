#!/bin/bash

# Enhanced script to update IP address in API configuration
# Usage: ./update-ip.sh [new_ip_address]

echo "🔌 KindBite IP Address Updater"
echo "================================"

if [ $# -eq 0 ]; then
    # Get current IP address automatically
    echo "🔍 Detecting current IP address..."
    
    # Try multiple methods to get IP
    NEW_IP=$(ifconfig | grep "inet " | grep -v 127.0.0.1 | head -1 | awk '{print $2}')
    
    if [ -z "$NEW_IP" ]; then
        # Fallback to curl method
        NEW_IP=$(curl -s https://api.ipify.org 2>/dev/null)
    fi
    
    if [ -z "$NEW_IP" ]; then
        # Another fallback
        NEW_IP=$(dig +short myip.opendns.com @resolver1.opendns.com 2>/dev/null)
    fi
    
    if [ -z "$NEW_IP" ]; then
        echo "❌ Error: Could not automatically detect IP address"
        echo "Please provide IP address manually:"
        echo "Usage: ./update-ip.sh [new_ip_address]"
        exit 1
    fi
    
    echo "✅ Detected IP address: $NEW_IP"
else
    NEW_IP=$1
    echo "📝 Using provided IP address: $NEW_IP"
fi

# Validate IP format
if [[ ! $NEW_IP =~ ^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "❌ Error: Invalid IP address format: $NEW_IP"
    exit 1
fi

# Test if the IP is reachable
echo "🔍 Testing connectivity to $NEW_IP:5001..."
if nc -z -w3 $NEW_IP 5001 2>/dev/null; then
    echo "✅ Backend is reachable at $NEW_IP:5001"
else
    echo "⚠️  Warning: Backend might not be reachable at $NEW_IP:5001"
    echo "   Make sure your backend server is running on port 5001"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "❌ Update cancelled"
        exit 1
    fi
fi

# Backup the original file
cp src/config/api.js src/config/api.js.backup
echo "💾 Backup created: src/config/api.js.backup"

# Update the API configuration file
if sed -i '' "s|DEV_API_URL: 'http://[0-9.]*:5001/api'|DEV_API_URL: 'http://$NEW_IP:5001/api'|" src/config/api.js; then
    echo "✅ Successfully updated API configuration"
else
    echo "❌ Failed to update API configuration"
    echo "Restoring backup..."
    cp src/config/api.js.backup src/config/api.js
    exit 1
fi

# Also update the fallback IPs array
sed -i '' "s|'192.168.1.119'|'$NEW_IP'|" src/config/api.js

echo ""
echo "🎉 IP Address Update Complete!"
echo "================================"
echo "✅ New API URL: http://$NEW_IP:5001/api"
echo "📱 Restart your app to use the new IP address"
echo ""
echo "💡 Tips:"
echo "   - The app will now automatically detect IP changes"
echo "   - No more manual reconnection needed!"
echo "   - Health monitoring will keep you connected"
echo ""
echo "🔍 To verify the update, check: src/config/api.js"
