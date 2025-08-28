import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  Dimensions,
  useWindowDimensions,
  TouchableOpacity,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  interpolate,
} from 'react-native-reanimated';
import LiquidGlass, { getBlurIntensity, getAdaptiveOverlay } from '../utils/liquidGlass';

const { width: screenWidth } = Dimensions.get('window');

const LiquidGlassCard = ({
  children,
  blurIntensity = 'medium',
  overlayColor = 'light',
  blurStyle = 'default',
  style,
  onPress,
  disabled = false,
  variant = 'default', // 'default', 'elevated', 'subtle', 'accent'
  responsive = true,
  testID,
  ...props
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const [isPressed, setIsPressed] = useState(false);
  const [isDarkBackground, setIsDarkBackground] = useState(false);
  
  // Animation values
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const shadowOpacity = useSharedValue(0.1);

  // Detect background brightness for adaptive overlay
  useEffect(() => {
    // This is a simplified detection - in a real app, you might want to use
    // a more sophisticated method to detect background brightness
    setIsDarkBackground(false);
  }, []);

  // Get responsive values
  const getResponsiveSpacing = (phone, tablet, desktop) => {
    if (!responsive) return phone;
    if (windowWidth >= LiquidGlass.breakpoints.desktop) return desktop;
    if (windowWidth >= LiquidGlass.breakpoints.tablet) return tablet;
    return phone;
  };

  // Get variant-specific styles
  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return {
          borderWidth: LiquidGlass.platform[Platform.OS].borderWidth,
          borderColor: LiquidGlass.border.medium,
          ...LiquidGlass.shadow.medium,
        };
      case 'subtle':
        return {
          borderWidth: 0.5,
          borderColor: LiquidGlass.border.light,
          ...LiquidGlass.shadow.light,
        };
      case 'accent':
        return {
          borderWidth: 1,
          borderColor: LiquidGlass.border.accent,
          ...LiquidGlass.shadow.medium,
        };
      default:
        return {
          borderWidth: LiquidGlass.platform[Platform.OS].borderWidth,
          borderColor: LiquidGlass.border.light,
          ...LiquidGlass.shadow.light,
        };
    }
  };

  // Animated styles
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const animatedShadowStyle = useAnimatedStyle(() => ({
    shadowOpacity: shadowOpacity.value,
  }));

  // Handle press animations
  const handlePressIn = () => {
    if (disabled) return;
    setIsPressed(true);
    scale.value = withSpring(0.98, { damping: 15, stiffness: 300 });
    opacity.value = withTiming(0.9, { duration: 100 });
    shadowOpacity.value = withTiming(0.05, { duration: 100 });
  };

  const handlePressOut = () => {
    if (disabled) return;
    setIsPressed(false);
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    opacity.value = withTiming(1, { duration: 100 });
    shadowOpacity.value = withTiming(0.1, { duration: 100 });
  };

  // Get blur intensity based on platform and style
  const getBlurValue = () => {
    const baseIntensity = getBlurIntensity(blurIntensity);
    
    switch (blurStyle) {
      case 'subtle':
        return Math.max(baseIntensity - 10, 5);
      case 'intense':
        return Math.min(baseIntensity + 10, 50);
      case 'adaptive':
        return isDarkBackground ? Math.max(baseIntensity - 5, 10) : baseIntensity;
      default:
        return baseIntensity;
    }
  };

  // Get overlay color
  const getOverlayValue = () => {
    return getAdaptiveOverlay(overlayColor, isDarkBackground);
  };

  // Component content
  const cardContent = (
    <View style={[styles.container, getVariantStyles(), style]} {...props}>
      {/* Background blur effect */}
      <BlurView
        intensity={getBlurValue()}
        style={[
          styles.blurContainer,
          { backgroundColor: getOverlayValue() }
        ]}
        tint={isDarkBackground ? 'dark' : 'light'}
      >
        {/* Gradient overlay for enhanced glass effect */}
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.05)',
            'rgba(255, 255, 255, 0.02)',
            'rgba(255, 255, 255, 0.05)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientOverlay}
        />
        
        {/* Content */}
        <View style={styles.content}>
          {children}
        </View>
      </BlurView>
    </View>
  );

  // Return with or without press handling
  if (onPress) {
    return (
      <Animated.View style={[animatedStyle, animatedShadowStyle]}>
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          activeOpacity={1}
          style={styles.touchable}
          testID={testID}
        >
          {cardContent}
        </TouchableOpacity>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[animatedStyle, animatedShadowStyle]}>
      {cardContent}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: LiquidGlass.borderRadius.medium,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  blurContainer: {
    flex: 1,
    borderRadius: LiquidGlass.borderRadius.medium,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: LiquidGlass.borderRadius.medium,
  },
  content: {
    flex: 1,
    padding: LiquidGlass.spacing.md,
  },
  touchable: {
    flex: 1,
  },
});

export default LiquidGlassCard;
