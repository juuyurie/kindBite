# 🔌 Backend Connection Management

## Overview
KindBite now features an **automatic backend connection system** that eliminates the need for manual reconnection every time your IP address changes.

## 🚀 What's New

### ✅ **Automatic IP Detection**
- Automatically detects your current IP address
- No more manual updates when changing WiFi networks
- Smart fallback system for common network ranges

### ✅ **Health Monitoring**
- Continuous connection health checks every 30 seconds
- Automatic reconnection attempts when connection is lost
- Real-time connection status updates

### ✅ **Smart Reconnection**
- Automatic retry with exponential backoff
- Configurable retry limits and delays
- User notifications for connection changes

## 🛠️ How It Works

### 1. **App Startup**
```javascript
// App.js automatically initializes the connection manager
await connectionManager.initialize();
```

### 2. **IP Detection**
- Tries to auto-detect current IP using multiple methods
- Falls back to common network ranges if auto-detection fails
- Tests connectivity before using an IP address

### 3. **Health Monitoring**
- Checks backend health every 30 seconds
- Automatically attempts reconnection if disconnected
- Updates UI with real-time connection status

### 4. **Fallback System**
```javascript
FALLBACK_IPS: [
  '192.168.1.119',  // Your current IP
  '192.168.1.100',  // Common router IP
  '192.168.0.100',  // Alternative network range
  '10.0.0.100',     // Another common range
]
```

## 📱 Usage

### **For Users**
- **No action required!** The app handles everything automatically
- Connection status is shown in the UI
- Manual reconnect button available if needed

### **For Developers**
```javascript
import { connectionManager } from './src/services/connectionManager';

// Get connection status
const status = connectionManager.getConnectionStatus();

// Manual reconnection
await connectionManager.attemptReconnection();

// Update IP manually
await connectionManager.updateIPAddress('192.168.1.100');
```

### **Adding Connection Status to Screens**
```javascript
import ConnectionStatus from '../components/ConnectionStatus';

// Simple status indicator
<ConnectionStatus />

// Detailed status with reconnect button
<ConnectionStatus showDetails={true} />
```

## 🔧 Configuration

### **Environment Variables**
- `__DEV__`: Automatically uses development settings
- Production: Uses `PROD_API_URL` from config

### **Customization**
```javascript
// In src/config/api.js
export const API_CONFIG = {
  maxRetries: 3,           // Max reconnection attempts
  retryDelay: 2000,        // Delay between retries (ms)
  healthCheckInterval: 30000, // Health check frequency (ms)
};
```

## 🚨 Troubleshooting

### **Connection Still Failing?**
1. **Check your backend server** is running on port 5001
2. **Verify network connectivity** between device and server
3. **Check firewall settings** on your server
4. **Use the update script** to manually set IP: `./update-ip.sh`

### **Manual IP Update**
```bash
# Auto-detect and update
./update-ip.sh

# Manual IP update
./update-ip.sh 192.168.1.100
```

### **Reset Connection Manager**
```javascript
// Force reinitialization
await connectionManager.initialize();
```

## 📊 Connection Status Indicators

| Status | Icon | Meaning |
|--------|------|---------|
| Connected | 🟢 | Backend is reachable |
| Connecting | 🔄 | Attempting to reconnect |
| Disconnected | 🔴 | No backend connection |

## 🔍 Debug Information

### **Console Logs**
The connection manager provides detailed logging:
```
🔌 Initializing connection manager...
✅ API URL initialized: http://192.168.1.119:5001/api
✅ Connection manager initialized
🔌 Connection status changed: Connected
```

### **Connection Testing**
```javascript
import { testBackendConnection } from './src/config/api';

const isConnected = await testBackendConnection();
console.log('Backend connected:', isConnected);
```

## 🎯 Best Practices

1. **Always use the connection manager** instead of direct API calls
2. **Handle connection errors gracefully** in your UI
3. **Show connection status** to users when relevant
4. **Test on different networks** to ensure reliability

## 🔄 Migration from Old System

### **Before (Manual)**
```javascript
// Had to manually update IP address
export const API_BASE_URL = 'http://192.168.1.119:5001/api';
```

### **After (Automatic)**
```javascript
// Automatically detects and manages IP
export let API_BASE_URL = null;
await initializeApiUrl(); // Auto-detects IP
```

## 📝 File Structure

```
src/
├── config/
│   └── api.js              # API configuration & IP detection
├── services/
│   └── connectionManager.js # Connection management service
├── components/
│   └── ConnectionStatus.jsx # Connection status UI component
└── utils/
    └── constants.js         # Updated to use dynamic API URL
```

## 🎉 Benefits

- ✅ **No more manual reconnection**
- ✅ **Automatic network adaptation**
- ✅ **Better user experience**
- ✅ **Reduced development overhead**
- ✅ **Robust error handling**
- ✅ **Real-time status monitoring**

---

**Need help?** Check the console logs for detailed connection information, or use the manual reconnect button in the UI.
