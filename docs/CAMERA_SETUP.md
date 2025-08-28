# Camera Functionality & IP Address Management

## 📸 Camera Features Added

### 1. PostFoodScreen Camera
- **Add Photo Button**: Tap to take a photo or choose from library
- **Photo Options**: Choose between camera or photo library
- **Image Preview**: See the captured/selected image before posting
- **Quality Settings**: Optimized for food photos (4:3 aspect ratio, 80% quality)

### 2. HomeScreen Quick Camera
- **Camera Button**: Quick 📷 button in the search bar
- **Instant Capture**: Take a photo and go directly to PostFood screen
- **Seamless Flow**: Captured image automatically appears in the post form

### 3. Reusable CameraButton Component
- **Easy Integration**: Use in any screen that needs camera functionality
- **Permission Handling**: Automatically requests camera/photo library permissions
- **Error Handling**: User-friendly error messages
- **Customizable**: Adjust text, style, and behavior

## 🔧 How to Use

### Taking Photos
1. **In PostFood Screen**: Tap "Add Photo" button
2. **In Home Screen**: Tap the 📷 camera button
3. **Choose Option**: 
   - "Take Photo" - Use camera
   - "Choose from Library" - Select existing photo
4. **Edit Photo**: Crop/adjust the image (4:3 aspect ratio)
5. **Confirm**: Photo appears in the form

### Camera Permissions
- First time: App will request camera and photo library access
- If denied: Tap "Settings" in the permission dialog to enable manually
- Permissions are remembered for future use

## 🌐 IP Address Management

### The Problem
When you switch WiFi networks, your computer's local IP address changes:
- **Previous WiFi**: `192.168.0.167`
- **Current WiFi**: `192.168.68.64`
- **Future WiFi**: Will be different

### Why This Happens
- `localhost` refers to the device running the app (your phone/simulator)
- Your backend runs on your computer, not your phone
- Mobile apps need the computer's actual network IP address
- WiFi routers assign different IP addresses to devices

### Solutions

#### 1. Quick Fix (Recommended)
```bash
# Run this script whenever you change WiFi networks
./update-ip.sh

# Or specify the IP manually
./update-ip.sh 192.168.68.64
```

#### 2. Manual Update
Edit `src/config/api.js`:
```javascript
export const API_CONFIG = {
  DEV_API_URL: 'http://YOUR_NEW_IP:5001/api',
  // ... rest of config
};
```

#### 3. Permanent Solutions
- **Static IP**: Configure your computer to use a fixed IP address
- **Hostname**: Use your computer's hostname instead of IP
- **ngrok**: Create a public tunnel (for development only)

### How the Script Works
```bash
# Automatically detect current IP
./update-ip.sh

# Update to specific IP
./update-ip.sh 192.168.68.64
```

The script:
1. Detects your current IP address
2. Updates `src/config/api.js` automatically
3. Shows the new API URL
4. Reminds you to restart the app

## 🚀 Testing

### Test Signup
1. Open the app
2. Go to Signup screen
3. Fill in the form
4. Tap "Create Account"
5. Should see success message

### Test Camera
1. Go to PostFood screen
2. Tap "Add Photo"
3. Choose "Take Photo"
4. Take a picture
5. Photo should appear in the form

### Test API Connection
1. In HomeScreen, tap "Test API" button
2. Check console for connection status
3. Should see successful API responses

## 🔍 Troubleshooting

### Camera Not Working
- Check camera permissions in device settings
- Restart the app after granting permissions
- Ensure `expo-camera` and `expo-image-picker` are installed

### API Connection Failed
- Run `./update-ip.sh` to update IP address
- Check if backend is running (`cd ../advancedDP && npm run dev`)
- Verify the IP address in `src/config/api.js`
- Restart the app after IP changes

### Signup/Login Issues
- Check backend server is running
- Verify API endpoints in backend logs
- Test API directly with curl commands
- Check network connectivity between devices

## 📱 Next Steps

1. **Test the camera functionality** in PostFood and Home screens
2. **Try signing up** with a new account
3. **Use the update-ip script** when you change WiFi networks
4. **Consider setting up a static IP** for more permanent development

The camera is now fully integrated and the IP address management is automated! 🎉
