// Ngrok Configuration - Centralized URL management
// This file ensures your ngrok URL stays consistent across app updates

export const NGROK_CONFIG = {
  // Your current ngrok URL - update this when ngrok restarts
  BASE_URL: 'https://60f6a8980edc.ngrok-free.app',
  
  // API endpoints
  API_BASE: '/api',
  
  // Full API URL
  get API_URL() {
    return `${this.BASE_URL}${this.API_BASE}`;
  },
  
  // Health check URL
  get HEALTH_URL() {
    return `${this.BASE_URL}/health`;
  },
  
  // Update URL when ngrok restarts
  updateUrl(newUrl) {
    this.BASE_URL = newUrl;
    console.log('🔄 Ngrok URL updated to:', newUrl);
  }
};

// Export the current API URL for easy access
export const getCurrentNgrokApiUrl = () => NGROK_CONFIG.API_URL;

// Export the current health URL for easy access
export const getCurrentNgrokHealthUrl = () => NGROK_CONFIG.HEALTH_URL;
