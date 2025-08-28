import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../utils/constants';
import LiquidGlass, { getBlurIntensity, getResponsiveValue } from '../utils/liquidGlass';

// Types
interface TabItem {
  name: string;
  icon: string;
  label: string;
  focusedIcon?: string;
}

interface LiquidTabBarProps {
  state: any;
  descriptors: any;
  navigation: any;
  tabs: TabItem[];
  showActionPill?: boolean;
  actionPillIcon?: string;
  actionPillLabel?: string;
  onActionPillPress?: () => void;
  onTabPress?: (index: number) => void;
}

const LiquidTabBar: React.FC<LiquidTabBarProps> = ({
  state,
  descriptors,
  navigation,
  tabs,
  showActionPill = false,
  actionPillIcon = 'add',
  actionPillLabel = 'Add',
  onActionPillPress,
  onTabPress,
}) => {
  const insets = useSafeAreaInsets();
  
  // Animation values for each tab
  const animatedValues = tabs.map(() => ({
    scale: useSharedValue(1),
    opacity: useSharedValue(0.7),
  }));

  const handleTabPress = (routeKey: string, index: number) => {
    // Animate the pressed tab
    animatedValues[index].scale.value = withSpring(0.9, {}, () => {
      animatedValues[index].scale.value = withSpring(1);
    });

    // Call the onTabPress callback if provided
    if (onTabPress) {
      onTabPress(index);
    }

    // Navigate to the tab
    navigation.navigate(routeKey);
  };

  const renderTab = (route: any, index: number) => {
    const { options } = descriptors[route.key];
    const label = options.tabBarLabel ?? options.title ?? route.name;
    const isFocused = state.index === index;
    const tabConfig = tabs.find(tab => tab.name === route.name) || tabs[index];

    // Animate focus state
    React.useEffect(() => {
      if (isFocused) {
        animatedValues[index].scale.value = withSpring(1.1);
        animatedValues[index].opacity.value = withTiming(1);
      } else {
        animatedValues[index].scale.value = withSpring(1);
        animatedValues[index].opacity.value = withTiming(0.7);
      }
    }, [isFocused, index]);

    const animatedIconStyle = useAnimatedStyle(() => ({
      transform: [{ scale: animatedValues[index].scale.value }],
      opacity: animatedValues[index].opacity.value,
    }));

    const animatedContainerStyle = useAnimatedStyle(() => ({
      transform: [{ scale: animatedValues[index].scale.value }],
    }));

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={isFocused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        testID={options.tabBarTestID}
        onPress={() => handleTabPress(route.key, index)}
        style={styles.tabItem}
        activeOpacity={0.8}
      >
        <Animated.View style={[styles.iconContainer, animatedContainerStyle]}>
          {/* Glassmorphic icon background */}
          <LinearGradient
            colors={[Colors.glass.secondary, Colors.glass.secondary]}
            style={[styles.iconBackground, isFocused && styles.iconBackgroundFocused]}
          >
            <Animated.View style={animatedIconStyle}>
              <Ionicons
                name={isFocused ? (tabConfig.focusedIcon || tabConfig.icon) : tabConfig.icon as any}
                size={24}
                color={Colors.primary} // All icons are now dark green
              />
            </Animated.View>
          </LinearGradient>
        </Animated.View>
        
        {/* Tab label */}
        <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
          {label}
        </Text>
        
        {/* Active indicator */}
        {isFocused && (
          <Animated.View style={styles.activeIndicator}>
            <LinearGradient
              colors={[Colors.primary, Colors.secondary]}
              style={styles.indicatorGradient}
            />
          </Animated.View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingBottom: 12, paddingHorizontal: 0 }]}>
      {/* Semi-opaque overlay to block clicks behind */}
      <View style={styles.overlay} pointerEvents="auto" />
      
      {/* Background blur effect */}
      <BlurView intensity={getBlurIntensity('medium')} style={styles.blurContainer}>
        {/* Glassmorphic background */}
        <LinearGradient
          colors={[Colors.glass.primary, Colors.glass.secondary]}
          style={styles.glassBackground}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        
        {/* No glass border - clean straight edges */}
        
        {/* Tab items */}
        <View style={styles.tabsContainer}>
          {state.routes.map((route: any, index: number) => renderTab(route, index))}
        </View>
      </BlurView>

      {/* Floating Action Pill */}
      {showActionPill && (
        <TouchableOpacity
          style={[styles.actionPill, { bottom: insets.bottom + 80 }]}
          onPress={onActionPillPress}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={[Colors.primary, Colors.secondary]}
            style={styles.actionPillGradient}
          >
            <Ionicons name={actionPillIcon as any} size={24} color={Colors.white} />
            <Text style={styles.actionPillLabel}>{actionPillLabel}</Text>
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9999, // Very high z-index to ensure it's on top
    elevation: 9999, // Android elevation
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: LiquidGlass.overlayColor.dark,
    zIndex: 9998, // Just below the tab bar
    elevation: 9998, // Android elevation
  },
  blurContainer: {
    borderTopLeftRadius: 0, // Rounded top-left corner
    borderTopRightRadius: 0, // Rounded top-right corner
    overflow: 'hidden',
    borderWidth: 0, // No border
    marginHorizontal: 0, // Full width
    marginBottom: 0, // No bottom margin - stick to bottom
    backgroundColor: LiquidGlass.overlayColor.light,
    zIndex: 10000, // Higher than overlay
    elevation: 10000, // Android elevation
  },
  glassBackground: {
    paddingVertical: 0, // Reduced even more to move icons up
    paddingHorizontal: 0, // No horizontal padding for full width
  },
  glassBorder: {
    // Removed - no more curved borders
  },
  tabsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 20, // Add some padding for the tabs
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4, // Reduced for better centering
    position: 'relative',
    minWidth: 70,
    flex: 1, // Take equal space
  },
  iconContainer: {
    width: 48, // Reduced from 56 to 48
    height: 48, // Reduced from 56 to 48
    borderRadius: 24, // Reduced from 28 to 24
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1, // Reduced from 2 to 1 to move icons even higher
    shadowColor: Colors.glass.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  iconBackground: {
    width: '100%',
    height: '100%',
    borderRadius: 24, // Reduced from 28 to 24
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0, // No border
  },
  iconBackgroundFocused: {
    borderColor: Colors.glass.highlight,
    shadowColor: Colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary, // Dark green for all tab labels
    textAlign: 'center',
    marginTop: 2,
  },
  tabLabelFocused: {
    color: Colors.primary, // Same dark green color for all tabs
    fontWeight: 'bold',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -10,
    width: 24,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  indicatorGradient: {
    width: '100%',
    height: '100%',
  },
  actionPill: {
    position: 'absolute',
    right: 20,
    borderRadius: 25,
    shadowColor: Colors.glass.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10001, // Higher than everything else
    zIndex: 10001, // Higher than everything else
  },
  actionPillGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  actionPillLabel: {
    color: Colors.white,
    fontWeight: '600',
    fontSize: 14,
    marginLeft: 8,
  },
});

export default LiquidTabBar;
