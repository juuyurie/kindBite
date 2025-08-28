// src/utils/constants.js

// New color palette - Updated with user's preferred colors
const Colors = {
  primary: '#2C6E48',        // Deep Green - Main brand color
  secondary: '#6E3C2C',      // Warm Brown - Secondary color
  background: '#D5EDE0',     // Light mint green background
  container: '#FFFFFF',      // White containers for content
  accent: '#6E2C42',         // Deep burgundy accent for interactive elements
  highlight: '#EDDBD5',      // Soft peach highlight color
  text: '#2C6E48',           // Dark green for primary text
  textSecondary: '#6E3C2C',  // Brown for secondary text

  // Additional utility colors
  white: '#FFFFFF',
  lightGray: '#D5EDE0',      // Light mint green for subtle backgrounds
  gray: '#6E3C2C',           // Brown for text
  darkGray: '#2C6E48',       // Dark green for headings
  error: '#6E2C42',          // Burgundy for errors
  success: '#2C6E48',        // Green for success
  warning: '#EDDBD5',        // Peach for warnings
  border: '#D5EDE0',         // Light mint green for borders
  shadow: '#000000',         // Black for shadows
  
  // Enhanced colors for messaging
  lightPrimary: '#E8F5E8',   // Very light green for unread highlights
  primaryLight: '#4A8B5A',   // Lighter shade of primary for avatars
  navbarBackground: '#F8F9FA', // Light background for navbar

  // Glassmorphism colors for liquid glass effect - Unified design
  glass: {
    primary: 'rgba(255, 255, 255, 0.95)',    // Almost white with slight transparency
    secondary: 'rgba(248, 249, 250, 0.9)',   // Very light gray with transparency (main background)
    border: 'rgba(233, 236, 239, 0.8)',      // Light border with transparency
    shadow: 'rgba(0, 0, 0, 0.08)',           // Subtle shadow
    backdrop: 'rgba(255, 255, 255, 0.98)',   // Almost white backdrop
    highlight: 'rgba(255, 255, 255, 1)',     // Pure white highlight
  },

  // Gradient colors for enhanced glass effect
  gradient: {
    start: 'rgba(255, 255, 255, 0.95)',
    end: 'rgba(248, 249, 250, 0.9)',
    accent: 'rgba(44, 110, 73, 0.08)',      // Primary color with very low transparency
  },

  // Page-specific backgrounds - kept white for cleaner look
  pageBackground: '#FFFFFF',                 // White background for clean appearance
  cardBackground: '#FFFFFF',                 // White for content cards
  sectionBackground: '#FFFFFF',              // White for sections
};

// Font families - Using system fonts that work in React Native
const Fonts = {
  logo: 'KindAvenue',  // Your chosen Kind Avenue font
  logoFallback: 'Georgia',  // Fallback serif font
  primary: 'System',    // System font for body text
  secondary: 'System',  // Secondary font for accents
};

// App-wide constants
const AppConstants = {
  // API endpoints (will be initialized dynamically)
  API_BASE_URL: null,

  // Storage keys
  STORAGE_KEYS: {
    USER_TOKEN: 'user_token',
    USER_DATA: 'user_data',
    ONBOARDING_COMPLETE: 'onboarding_complete',
  },

  // Validation rules
  VALIDATION: {
    MIN_PASSWORD_LENGTH: 6,
    MIN_TITLE_LENGTH: 3,
    MIN_DESCRIPTION_LENGTH: 10,
  },

  // UI constants
  UI: {
    BORDER_RADIUS: 8,
    BORDER_RADIUS_LARGE: 12,
    BORDER_RADIUS_SMALL: 4,
    PADDING: 16,
    PADDING_SMALL: 8,
    PADDING_LARGE: 24,
    MARGIN: 16,
    MARGIN_SMALL: 8,
    MARGIN_LARGE: 24,
  },

  // Default values
  DEFAULTS: {
    AVATAR: 'https://via.placeholder.com/100x100/4A8B5A/FFFFFF?text=U',
    AVATAR_FALLBACK: 'https://via.placeholder.com/100x100/4A8B5A/FFFFFF?text=U',
  },
};

// Food categories
const FoodCategories = [
  'Baked Goods',
  'Desserts',
  'Produce',
  'Dairy',
  'Grains',
  'Canned Goods',
  'Frozen Foods',
  'Other',
];

// Food status options
const FoodStatus = {
  AVAILABLE: 'available',
  REQUESTED: 'requested',
  CLAIMED: 'claimed',
  EXPIRED: 'expired',
};

// Performance configuration
export const PERFORMANCE = {
  ENABLE_DEBUG_LOGS: false, // Set to false in production for better performance
  ENABLE_CONSOLE_LOGS: false, // Disable console logs for better performance
  IMAGE_CACHE_TIMEOUT: 30000, // 30 seconds
  API_CACHE_TIMEOUT: 30000, // 30 seconds
  LAZY_LOAD_DELAY: 100, // milliseconds
  MAX_INITIAL_FOODS: 20, // Number of foods to load initially
};

// Export everything except the async functions
export { Colors, Fonts, AppConstants, FoodCategories, FoodStatus };
export default Colors;
