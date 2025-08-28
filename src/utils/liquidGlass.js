import { Platform, Dimensions } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Liquid Glass Design System Constants
export const LiquidGlass = {
  // Blur intensities for different contexts
  blurIntensity: {
    light: Platform.OS === 'ios' ? 20 : 15,
    medium: Platform.OS === 'ios' ? 30 : 25,
    heavy: Platform.OS === 'ios' ? 40 : 35,
    extreme: Platform.OS === 'ios' ? 50 : 40,
  },

  // Overlay colors with proper transparency
  overlayColor: {
    light: 'rgba(255, 255, 255, 0.1)',
    medium: 'rgba(255, 255, 255, 0.15)',
    heavy: 'rgba(255, 255, 255, 0.2)',
    dark: 'rgba(0, 0, 0, 0.1)',
    accent: 'rgba(44, 110, 73, 0.15)', // Your primary color
  },

  // Border styles for glass effects
  border: {
    light: 'rgba(255, 255, 255, 0.2)',
    medium: 'rgba(255, 255, 255, 0.3)',
    heavy: 'rgba(255, 255, 255, 0.4)',
    accent: 'rgba(44, 110, 73, 0.3)',
  },

  // Shadow configurations
  shadow: {
    light: {
      shadowColor: 'rgba(0, 0, 0, 0.1)',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
      elevation: 2,
    },
    medium: {
      shadowColor: 'rgba(0, 0, 0, 0.15)',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 12,
      elevation: 4,
    },
    heavy: {
      shadowColor: 'rgba(0, 0, 0, 0.2)',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 8,
    },
  },

  // Border radius for different component types
  borderRadius: {
    small: 8,
    medium: 16,
    large: 24,
    extraLarge: 32,
    pill: 50,
  },

  // Spacing for responsive design
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 48,
  },

  // Responsive breakpoints
  breakpoints: {
    phone: 480,
    tablet: 768,
    desktop: 1024,
  },

  // Platform-specific adjustments
  platform: {
    ios: {
      blurIntensity: 30,
      borderWidth: 0.5,
      shadowRadius: 12,
    },
    android: {
      blurIntensity: 25,
      borderWidth: 1,
      shadowRadius: 8,
    },
  },
};

// Helper function to get responsive values
export const getResponsiveValue = (phone, tablet, desktop) => {
  if (screenWidth >= LiquidGlass.breakpoints.desktop) return desktop;
  if (screenWidth >= LiquidGlass.breakpoints.tablet) return tablet;
  return phone;
};

// Helper function to get platform-specific blur intensity
export const getBlurIntensity = (intensity = 'medium') => {
  const baseIntensity = LiquidGlass.blurIntensity[intensity];
  return Platform.OS === 'ios' ? baseIntensity : Math.max(baseIntensity - 5, 10);
};

// Helper function to get adaptive overlay color based on background
export const getAdaptiveOverlay = (baseColor = 'light', isDarkBackground = false) => {
  if (isDarkBackground) {
    return LiquidGlass.overlayColor.light;
  }
  return LiquidGlass.overlayColor[baseColor];
};

export default LiquidGlass;
