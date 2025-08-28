# Location Screen Feature

## Overview
The Location Screen is a new feature in KindBite that collects the user's location after login/signup, before they access the Food Feed. This ensures users can see relevant food shares in their area.

## Features

### 🎯 **Location Collection**
- **Current Location**: Uses device GPS with expo-location
- **Manual Entry**: Allows users to type city, suburb, or postcode
- **Privacy Focused**: Only stores city/suburb, never exact coordinates

### 🎨 **User Experience**
- **Welcome Message**: Friendly introduction explaining the purpose
- **Visual Illustration**: Food-themed icon design with location, restaurant, and heart icons
- **Loading States**: Shows progress when getting current location
- **Error Handling**: Graceful fallbacks for location failures

### 🔒 **Privacy & Security**
- **Minimal Data**: Only stores city/suburb name
- **No Tracking**: Exact coordinates are never stored or shared
- **User Control**: Users can choose between automatic or manual location entry

## Technical Implementation

### **Dependencies**
- `expo-location`: For GPS and reverse geocoding
- `@react-native-async-storage/async-storage`: For persistent storage

### **Files Created/Modified**
- `src/screens/LocationScreen.jsx` - Main location screen component
- `src/services/locationService.js` - Location storage service
- `src/hooks/useLocationCheck.js` - Hook to check if location is set
- `src/navigation/AppNavigator.jsx` - Updated navigation flow
- `app.json` - Added location permissions

### **Navigation Flow**
1. **Login/Signup** → **Location Screen** (if no location set)
2. **Location Screen** → **Main App** (after location is set)
3. **Subsequent App Opens** → **Main App** (skips Location Screen)

### **Permissions Added**
- **iOS**: `NSLocationWhenInUseUsageDescription`
- **Android**: `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`

## Usage

### **For Users**
1. Complete login or signup
2. Choose location method:
   - **"Use My Current Location"**: Automatically detects city/suburb
   - **Manual Entry**: Type your city, suburb, or postcode
3. Tap "Continue to Food Feed"
4. Location is saved and you're taken to the main app

### **For Developers**
- Location is stored in AsyncStorage with key `user_location`
- Use `locationService.hasLocation()` to check if location is set
- Use `locationService.getLocation()` to retrieve stored location
- Location Screen automatically shows for new users

## Design Principles

### **Accessibility**
- High contrast text and buttons
- Clear visual hierarchy
- Descriptive button labels
- Loading indicators for async operations

### **Responsiveness**
- Adapts to different screen sizes
- Safe area aware
- Keyboard avoiding behavior
- Touch-friendly button sizes

### **Brand Consistency**
- Uses app's color palette (Colors.primary, Colors.accent, etc.)
- Consistent with existing UI components
- Matches overall app aesthetic

## Future Enhancements

### **Potential Improvements**
- **Location Validation**: Verify entered locations are valid
- **Recent Locations**: Remember previously used locations
- **Map Integration**: Show map preview of selected area
- **Location Updates**: Allow users to change location later
- **Offline Support**: Cache location data for offline use

### **Integration Opportunities**
- **Food Filtering**: Use location for distance-based food filtering
- **Local Notifications**: Alert users to nearby food shares
- **Community Features**: Show local food sharing statistics
- **Regional Settings**: Adapt app content based on location

## Testing

### **Test Scenarios**
1. **New User Flow**: Login → Location Screen → Main App
2. **Returning User Flow**: App opens directly to Main App
3. **Location Permission**: Grant/deny location access
4. **Manual Entry**: Type various location formats
5. **Error Handling**: Test network failures and timeouts
6. **Navigation**: Ensure proper screen transitions

### **Device Testing**
- **iOS**: Test location permissions and accuracy
- **Android**: Test location permissions and accuracy
- **Different Sizes**: Test on various screen dimensions
- **Orientations**: Test portrait and landscape modes

## Support

For any issues or questions about the Location Screen feature, please refer to:
- Location permissions troubleshooting
- Expo Location documentation
- React Navigation setup
- AsyncStorage implementation
