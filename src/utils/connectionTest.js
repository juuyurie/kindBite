// Simple connection test utility
import { API_CONFIG } from '../config/api';

export const testCurrentConnection = async () => {
  try {
    console.log('🔍 Testing current API connection...');
    
    // Get the current API URL
    const apiUrl = await API_CONFIG.getCurrentApiUrl();
    console.log('📡 Current API URL:', apiUrl);
    
    // Test the health endpoint
    const healthUrl = apiUrl.replace('/api', '') + '/api/health';
    console.log('🏥 Testing health endpoint:', healthUrl);
    
    const healthResponse = await fetch(healthUrl, {
      headers: {
        'ngrok-skip-browser-warning': 'true'
      }
    });
    
    console.log('📊 Health response status:', healthResponse.status);
    console.log('📋 Health response headers:', Object.fromEntries(healthResponse.entries()));
    
    const healthData = await healthResponse.text();
    console.log('📄 Health response body:', healthData);
    
    // Test the login endpoint with demo credentials
    console.log('🔐 Testing login endpoint with demo credentials...');
    const loginResponse = await fetch(`${apiUrl}/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      },
      body: JSON.stringify({
        email: 'demo@kindbite.com',
        password: 'demo123'
      })
    });
    
    console.log('📊 Login response status:', loginResponse.status);
    console.log('📋 Login response headers:', Object.fromEntries(loginResponse.entries()));
    
    const loginData = await loginResponse.text();
    console.log('📄 Login response body:', loginData);
    
    return {
      success: true,
      apiUrl,
      healthStatus: healthResponse.status,
      loginStatus: loginResponse.status,
      healthData,
      loginData
    };
    
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const logCurrentApiState = () => {
  console.log('🔍 Current API State:');
  console.log('DEV_API_URL:', API_CONFIG.DEV_API_URL);
  console.log('PROD_API_URL:', API_CONFIG.PROD_API_URL);
  console.log('__DEV__:', __DEV__);
};
