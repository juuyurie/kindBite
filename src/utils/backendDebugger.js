// Backend Connection Debugger Utility
import { updateDevApiUrl } from '../config/api';

// Debug utility to help troubleshoot backend connection issues
export const debugBackendConnection = async () => {
  console.log('🔍 === BACKEND CONNECTION DEBUG ===');
  
      console.log('✅ Using local backend URL: http://192.168.1.116:8080/api');
  console.log('💡 This should provide stable connection to your backend');
  
  console.log('🔍 === END DEBUG ===');
};

// Quick test function for ngrok URL
export const quickTest = async () => {
  try {
    console.log('🧪 Testing ngrok connection...');
    const response = await fetch('http://192.168.1.116:8080/api/health');
    
    if (response.ok) {
      const data = await response.json();
      console.log('✅ Ngrok connection working!', data);
      return true;
    } else {
      console.log('❌ Ngrok connection failed:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Ngrok connection error:', error.message);
    return false;
  }
};

// Export the functions for easy access
export { updateDevApiUrl };
