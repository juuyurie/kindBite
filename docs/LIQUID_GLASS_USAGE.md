# Liquid Glass Design System - Usage Guide

This guide shows how to implement Apple's iOS 26 Liquid Glass design throughout your React Native Expo app using the new components and utilities.

## **Components Overview**

### **1. LiquidGlassCard**
A reusable component that wraps any content with beautiful glassmorphism effects.

```jsx
import LiquidGlassCard from '../components/LiquidGlassCard';

// Basic usage
<LiquidGlassCard>
  <Text>Your content here</Text>
</LiquidGlassCard>

// With custom props
<LiquidGlassCard
  blurIntensity="medium"        // 'light', 'medium', 'heavy', 'extreme'
  overlayColor="light"          // 'light', 'medium', 'heavy', 'dark', 'accent'
  blurStyle="default"           // 'default', 'subtle', 'intense', 'adaptive'
  variant="elevated"            // 'default', 'elevated', 'subtle', 'accent'
  responsive={true}             // Enable responsive design
  onPress={() => {}}            // Make it touchable
  style={{ margin: 20 }}        // Custom styles
>
  <Text>Interactive glass card</Text>
</LiquidGlassCard>
```

### **2. LiquidGlassHeader**
A beautiful header component with glassmorphism effects.

```jsx
import LiquidGlassHeader from '../components/LiquidGlassHeader';

<LiquidGlassHeader
  title="Screen Title"
  subtitle="Optional subtitle text"
  variant="elevated"            // 'default', 'elevated', 'subtle'
  blurIntensity="medium"        // 'light', 'medium', 'heavy'
  leftComponent={<BackButton />}
  rightComponent={<SettingsButton />}
>
  {/* Custom header content */}
  <CustomHeaderContent />
</LiquidGlassHeader>
```

### **3. LiquidGlass Utilities**
Constants and helper functions for consistent design.

```jsx
import LiquidGlass, { 
  getBlurIntensity, 
  getResponsiveValue,
  getAdaptiveOverlay 
} from '../utils/liquidGlass';

// Get platform-specific blur intensity
const blurValue = getBlurIntensity('medium');

// Get responsive spacing
const spacing = getResponsiveValue(16, 20, 24); // phone, tablet, desktop

// Get adaptive overlay color
const overlayColor = getAdaptiveOverlay('light', isDarkBackground);
```

## **Implementation Examples**

### **Bottom Navigation Tab**
The bottom tab bar now uses enhanced liquid glass effects:

```jsx
// In AppNavigator.jsx
<LiquidTabBar
  state={state}
  descriptors={descriptors}
  navigation={navigation}
  tabs={tabConfig}
  showActionPill={false}
/>
```

### **Screen Headers**
Replace traditional headers with liquid glass:

```jsx
// Before
<View style={styles.header}>
  <Text style={styles.title}>Food Feed</Text>
</View>

// After
<LiquidGlassHeader
  title="Food Feed"
  subtitle="Discover and share food with your community"
  variant="elevated"
  blurIntensity="medium"
/>
```

### **Search Bars and Input Fields**
Wrap input fields with glass effects:

```jsx
<LiquidGlassCard
  variant="subtle"
  blurIntensity="light"
  style={styles.searchCard}
>
  <TextInput
    style={styles.searchInput}
    placeholder="Search for food..."
    value={searchQuery}
    onChangeText={handleSearch}
  />
</LiquidGlassCard>
```

### **Tab Interfaces**
Enhance tab switches with glass effects:

```jsx
<LiquidGlassCard
  variant="subtle"
  blurIntensity="light"
  style={styles.tabCard}
>
  <View style={styles.tabContainer}>
    <TouchableOpacity style={[styles.tab, activeTab === 'all' && styles.activeTab]}>
      <Text>All Posts</Text>
    </TouchableOpacity>
    <TouchableOpacity style={[styles.tab, activeTab === 'my' && styles.activeTab]}>
      <Text>My Posts</Text>
    </TouchableOpacity>
  </View>
</LiquidGlassCard>
```

### **Content Cards**
Wrap content sections with glass effects:

```jsx
<LiquidGlassCard
  variant="elevated"
  blurIntensity="medium"
  style={styles.contentCard}
>
  <View style={styles.content}>
    <Text>Your content here</Text>
  </View>
</LiquidGlassCard>
```

## **Responsive Design**

The system automatically adapts to different screen sizes:

```jsx
// Spacing automatically adjusts
const spacing = getResponsiveValue(16, 20, 24); // phone, tablet, desktop

// Font sizes scale appropriately
const fontSize = getResponsiveValue(24, 28, 32); // phone, tablet, desktop

// Margins and padding adapt
const margin = getResponsiveValue(16, 20, 24); // phone, tablet, desktop
```

## **Platform-Specific Behavior**

### **iOS**
- Higher blur intensity (30-50)
- Thinner borders (0.5px)
- Enhanced shadows
- Native blur effects

### **Android**
- Optimized blur intensity (15-40)
- Thicker borders (1px)
- Elevation-based shadows
- Fallback blur implementation

## **Customization Options**

### **Blur Intensity Levels**
- `light`: Subtle blur (iOS: 20, Android: 15)
- `medium`: Standard blur (iOS: 30, Android: 25)
- `heavy`: Strong blur (iOS: 40, Android: 35)
- `extreme`: Maximum blur (iOS: 50, Android: 40)

### **Overlay Colors**
- `light`: White with transparency
- `medium`: Enhanced white overlay
- `heavy`: Strong white overlay
- `dark`: Dark overlay for light backgrounds
- `accent`: Your primary color with transparency

### **Variants**
- `default`: Standard glass effect
- `elevated`: Enhanced shadows and borders
- `subtle`: Minimal glass effect
- `accent`: Accent color highlights

## **Best Practices**

1. **Use consistent blur intensities** across similar components
2. **Layer components properly** with appropriate z-index values
3. **Maintain readability** by choosing appropriate overlay colors
4. **Test on both platforms** to ensure consistent experience
5. **Use responsive values** for cross-device compatibility

## **Performance Considerations**

- Blur effects are optimized for each platform
- Animations use native driver when possible
- Responsive calculations are memoized
- Platform-specific optimizations are applied automatically

## **Troubleshooting**

### **Blur not working on Android**
- Ensure `expo-blur` is properly installed
- Check that `react-native-reanimated` is configured
- Verify babel configuration includes the reanimated plugin

### **Performance issues**
- Reduce blur intensity for complex screens
- Use `responsive={false}` for static layouts
- Consider using `variant="subtle"` for multiple cards

### **Layout issues**
- Check z-index values for proper layering
- Ensure proper margin/padding for content spacing
- Verify safe area handling on different devices
