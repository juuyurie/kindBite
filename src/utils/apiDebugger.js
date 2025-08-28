// API Debug Utility for troubleshooting connection issues
import { API_CONFIG } from '../config/api';

export const debugApiConnection = async () => {
  console.log('🔍 Starting API connection debug...');
  
  try {
    // Test 1: Check if we can get the API URL
    console.log('📡 Test 1: Getting API URL...');
    const apiUrl = await API_CONFIG.getCurrentApiUrl();
    console.log('✅ API URL:', apiUrl);
    
    // Test 2: Test basic connectivity
    console.log('📡 Test 2: Testing basic connectivity...');
    const response = await fetch(`${apiUrl.replace('/api', '')}/api/health`);
    console.log('✅ Health check response:', response.status, response.statusText);
    
    // Test 3: Test login endpoint with invalid credentials
    console.log('📡 Test 3: Testing login endpoint...');
    const loginResponse = await fetch(`${apiUrl}/users/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      },
      body: JSON.stringify({
        email: 'test@example.com',
        password: 'wrongpassword'
      })
    });
    
    console.log('✅ Login test response:', loginResponse.status, loginResponse.statusText);
    
    // Test 4: Check response content type
    const contentType = loginResponse.headers.get('content-type');
    console.log('✅ Content-Type header:', contentType);
    
    // Test 5: Try to read response body
    try {
      const responseText = await loginResponse.text();
      console.log('✅ Response body (first 200 chars):', responseText.substring(0, 200));
      
      // Try to parse as JSON
      try {
        const jsonData = JSON.parse(responseText);
        console.log('✅ Successfully parsed as JSON:', jsonData);
      } catch (jsonError) {
        console.log('❌ Failed to parse as JSON:', jsonError.message);
        console.log('❌ Response starts with:', responseText.substring(0, 50));
      }
    } catch (readError) {
      console.log('❌ Failed to read response body:', readError.message);
    }
    
    return {
      success: true,
      apiUrl,
      healthCheck: response.status,
      loginTest: loginResponse.status,
      contentType
    };
    
  } catch (error) {
    console.error('❌ API debug failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

export const testSpecificEndpoint = async (endpoint, method = 'GET', body = null) => {
  try {
    const apiUrl = await API_CONFIG.getCurrentApiUrl();
    const url = `${apiUrl}${endpoint}`;
    
    console.log(`🧪 Testing endpoint: ${method} ${url}`);
    
    const config = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      }
    };
    
    if (body) {
      config.body = JSON.stringify(body);
    }
    
    const response = await fetch(url, config);
    console.log('📊 Response status:', response.status);
    console.log('📊 Response headers:', Object.fromEntries(response.headers.entries()));
    
    const responseText = await response.text();
    console.log('📊 Response body:', responseText);
    
    return {
      status: response.status,
      headers: Object.fromEntries(response.headers.entries()),
      body: responseText
    };
    
  } catch (error) {
    console.error('❌ Endpoint test failed:', error);
    throw error;
  }
};
