// API Initialization Utility
import { initializeApiUrl, testBackendConnection } from '../config/api';
import { NGROK_CONFIG } from '../config/ngrokConfig';

let currentApiUrl = null;
let isInitialized = false;

// Initialize the API URL
export const initializeApi = async () => {
  try {
    console.log('🔌 Initializing API...');
    currentApiUrl = await initializeApiUrl();
    isInitialized = true;
    console.log('✅ API initialized with URL:', currentApiUrl);
    return currentApiUrl;
  } catch (error) {
    console.error('❌ Failed to initialize API:', error);
    // Fallback to configured ngrok URL
    currentApiUrl = NGROK_CONFIG.API_URL;
    isInitialized = true;
    console.warn('⚠️ Using fallback API URL (ngrok):', currentApiUrl);
    return currentApiUrl;
  }
};

// Force reinitialization (useful for connection issues)
export const forceReinitialize = async () => {
  console.log('🔄 Force reinitializing API...');
  isInitialized = false;
  currentApiUrl = null;
  return await initializeApi();
};

// Get the current API URL
export const getCurrentApiUrl = () => {
  if (!isInitialized) {
    console.warn('⚠️ API not initialized. Call initializeApi() first.');
    return null;
  }
  return currentApiUrl;
};

// Test backend connection
export const testConnection = async () => {
  try {
    return await testBackendConnection();
  } catch (error) {
    console.error('Connection test failed:', error);
    return false;
  }
};

// Update the API URL
export const updateApiUrl = (newUrl) => {
  currentApiUrl = newUrl;
  console.log('🔄 API URL updated to:', newUrl);
};

// Check if API is initialized
export const isApiInitialized = () => isInitialized;

// Reset initialization state (useful for testing)
export const resetApiInitialization = () => {
  isInitialized = false;
  currentApiUrl = null;
};
