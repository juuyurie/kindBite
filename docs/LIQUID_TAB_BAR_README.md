# LiquidTabBar - Glassmorphism Tab Bar Component

A beautiful, animated tab bar component with liquid glass effects for React Native and Expo Router applications.

## ✨ Features

- **Glassmorphism Design**: Translucent background with blur effects
- **Smooth Animations**: Tab icons scale and fade using React Native Reanimated
- **Cross-platform Blur**: Uses `expo-blur` for consistent blur effects
- **Safe Area Support**: Properly handles device safe areas
- **Floating Action Pill**: Optional floating action button
- **TypeScript Support**: Fully typed with TypeScript interfaces
- **Expo Router Ready**: Designed to work seamlessly with Expo Router

## 🚀 Installation

Install the required dependencies:

```bash
npm install expo-blur expo-linear-gradient react-native-reanimated expo-liquid-glass-view
```

## 📱 Usage

### Basic Implementation

```tsx
import React from 'react';
import { Tabs } from 'expo-router';
import LiquidTabBar from '../components/LiquidTabBar';

export default function TabLayout() {
  const tabConfig = [
    {
      name: 'index',
      icon: 'home-outline',
      label: 'Home',
      focusedIcon: 'home',
    },
    {
      name: 'profile',
      icon: 'person-outline',
      label: 'Profile',
      focusedIcon: 'person',
    },
  ];

  return (
    <View style={{ flex: 1 }}>
      {/* Your tab screens */}
      <Tabs screenOptions={{ tabBarStyle: { display: 'none' } }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="profile" />
      </Tabs>

      {/* Custom tab bar */}
      <LiquidTabBar
        state={state}
        descriptors={descriptors}
        navigation={navigation}
        tabs={tabConfig}
      />
    </View>
  );
}
```

### With Action Pill

```tsx
<LiquidTabBar
  state={state}
  descriptors={descriptors}
  navigation={navigation}
  tabs={tabConfig}
  showActionPill={true}
  actionPillIcon="add"
  actionPillLabel="New Post"
  onActionPillPress={() => {
    // Handle action pill press
    router.push('/new-post');
  }}
/>
```

## 🎨 Customization

### Colors

The component uses colors from your `Colors` constants. Make sure you have these glassmorphism colors defined:

```tsx
const Colors = {
  // ... your existing colors
  glass: {
    primary: 'rgba(255, 255, 255, 0.25)',
    secondary: 'rgba(255, 255, 255, 0.15)',
    border: 'rgba(255, 255, 255, 0.3)',
    shadow: 'rgba(0, 0, 0, 0.1)',
    highlight: 'rgba(255, 255, 255, 0.4)',
  },
  gradient: {
    start: 'rgba(255, 255, 255, 0.3)',
    end: 'rgba(255, 255, 255, 0.1)',
    accent: 'rgba(44, 110, 73, 0.2)',
  },
};
```

### Tab Configuration

Each tab should have:

```tsx
interface TabItem {
  name: string;        // Route name
  icon: string;        // Ionicons name for unfocused state
  label: string;       // Display label
  focusedIcon?: string; // Ionicons name for focused state (optional)
}
```

## 🔧 Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `state` | `any` | - | Navigation state object |
| `descriptors` | `any` | - | Navigation descriptors |
| `navigation` | `any` | - | Navigation object |
| `tabs` | `TabItem[]` | - | Array of tab configurations |
| `showActionPill` | `boolean` | `false` | Show floating action pill |
| `actionPillIcon` | `string` | `'add'` | Icon for action pill |
| `actionPillLabel` | `string` | `'Add'` | Label for action pill |
| `onActionPillPress` | `() => void` | - | Action pill press handler |

## 🎭 Animations

The component includes several animations:

- **Tab Press**: Scale down then bounce back
- **Focus State**: Smooth scale and opacity transitions
- **Active Indicator**: Gradient bar below active tab
- **Icon Container**: Subtle shadow and border effects

## 📱 Platform Support

- **iOS**: Full blur effects with `expo-blur`
- **Android**: Blur effects with fallback to transparency
- **Web**: CSS backdrop-filter when supported

## 🎯 Integration with Expo Router

The component is designed to work with Expo Router's `(tabs)` layout. Use the provided `useLiquidTabBar` hook for proper integration:

```tsx
import { useLiquidTabBar } from '../hooks/useLiquidTabBar';

export default function TabLayout() {
  const { state, descriptors, navigation } = useLiquidTabBar();
  
  return (
    <LiquidTabBar
      state={state}
      descriptors={descriptors}
      navigation={navigation}
      tabs={tabConfig}
    />
  );
}
```

## 🎨 Styling

The component uses a glassmorphism design with:

- Rounded corners (30px border radius)
- Translucent backgrounds
- Subtle borders and shadows
- Gradient overlays
- Blur effects

## 🔍 Troubleshooting

### Blur not working on Android
Make sure you have the latest version of `expo-blur` and that your app has the proper permissions.

### Animations not smooth
Ensure `react-native-reanimated` is properly configured in your `babel.config.js`:

```js
module.exports = {
  plugins: ['react-native-reanimated/plugin'],
};
```

### Tab navigation not working
Verify that your `state`, `descriptors`, and `navigation` objects are properly passed from the `useLiquidTabBar` hook.

## 📄 License

This component is part of your KindBite app. Feel free to modify and use as needed.

## 🤝 Contributing

To enhance the component:

1. Add new animation types
2. Implement additional glassmorphism effects
3. Add more customization options
4. Improve TypeScript types
5. Add unit tests

---

**Note**: This component requires Expo SDK 49+ and React Native 0.72+ for optimal performance.
