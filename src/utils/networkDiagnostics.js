// Network Diagnostics Tool
// Helps troubleshoot connection issues between frontend and backend

import { Platform } from 'react-native';

export const testNetworkConnectivity = async () => {
  const results = {
    timestamp: new Date().toISOString(),
    deviceInfo: {
      platform: Platform.OS,
      isSimulator: __DEV__,
    },
    tests: {}
  };

  console.log('🔍 Starting network diagnostics...');

  // Test 1: Check if device can reach common IPs
  const ipTests = [
      { name: 'localhost', url: 'http://localhost:5001/health' },
  { name: '192.168.1.116', url: 'http://192.168.1.116:5001/health' },
  { name: '10.0.2.2', url: 'http://10.0.2.2:5001/health' }, // Android emulator
  { name: '127.0.0.1', url: 'http://127.0.0.1:5001/health' },
  ];

  for (const test of ipTests) {
    try {
      console.log(`🧪 Testing ${test.name}...`);
      const startTime = Date.now();
      
      const response = await fetch(test.url, {
        method: 'GET',
        timeout: 5000,
      });
      
      const endTime = Date.now();
      const responseTime = endTime - startTime;
      
      results.tests[test.name] = {
        success: response.ok,
        status: response.status,
        responseTime: `${responseTime}ms`,
        timestamp: new Date().toISOString()
      };
      
      if (response.ok) {
        console.log(`✅ ${test.name}: Success (${responseTime}ms)`);
      } else {
        console.log(`⚠️ ${test.name}: HTTP ${response.status}`);
      }
      
    } catch (error) {
      results.tests[test.name] = {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
      console.log(`❌ ${test.name}: Failed - ${error.message}`);
    }
  }

  // Test 2: Check DNS resolution
  try {
    console.log('🧪 Testing DNS resolution...');
    const dnsStart = Date.now();
    
    // Try to resolve a known domain
    const dnsResponse = await fetch('https://httpbin.org/get', {
      method: 'GET',
      timeout: 10000,
    });
    
    const dnsEnd = Date.now();
    const dnsTime = dnsEnd - dnsStart;
    
    results.tests.dns = {
      success: dnsResponse.ok,
      responseTime: `${dnsTime}ms`,
      timestamp: new Date().toISOString()
    };
    
    console.log(`✅ DNS: Success (${dnsTime}ms)`);
    
  } catch (error) {
    results.tests.dns = {
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
    console.log(`❌ DNS: Failed - ${error.message}`);
  }

  // Test 3: Check network type (simplified)
  try {
    // Basic network check without external packages
    const networkTest = await fetch('https://httpbin.org/get', {
      method: 'GET',
      timeout: 5000,
    });
    
    results.networkInfo = {
      isConnected: networkTest.ok,
      timestamp: new Date().toISOString()
    };
    console.log('📱 Basic network connectivity:', networkTest.ok ? 'Good' : 'Poor');
  } catch (error) {
    results.networkInfo = {
      isConnected: false,
      error: error.message,
      timestamp: new Date().toISOString()
    };
    console.log('⚠️ Could not test basic network connectivity:', error.message);
  }

  // Summary
  const successfulTests = Object.values(results.tests).filter(test => test.success).length;
  const totalTests = Object.keys(results.tests).length;
  
  results.summary = {
    totalTests,
    successfulTests,
    successRate: `${Math.round((successfulTests / totalTests) * 100)}%`,
    timestamp: new Date().toISOString()
  };

  console.log('📊 Network Diagnostics Summary:');
  console.log(`   Total Tests: ${totalTests}`);
  console.log(`   Successful: ${successfulTests}`);
  console.log(`   Success Rate: ${results.summary.successRate}`);
  
  // Recommendations
  if (successfulTests === 0) {
    console.log('🚨 All tests failed! Check your network configuration.');
    console.log('💡 Try:');
    console.log('   1. Ensure device and computer are on same WiFi network');
    console.log('   2. Check firewall settings');
    console.log('   3. Verify backend is running on 0.0.0.0:5001');
  } else if (successfulTests < totalTests) {
    console.log('⚠️ Some tests failed. Partial connectivity issues detected.');
    console.log('💡 Try using the working IP address for your backend.');
  } else {
    console.log('✅ All tests passed! Network connectivity is good.');
  }

  return results;
};

export const getRecommendedBackendUrl = (diagnosticResults) => {
  if (!diagnosticResults || !diagnosticResults.tests) {
    return 'http://192.168.1.116:8080'; // Default fallback
  }

  // Find the first successful test
  for (const [name, test] of Object.entries(diagnosticResults.tests)) {
    if (test.success && name !== 'dns') {
      switch (name) {
        case 'localhost':
          return 'http://localhost:5001';
        case '192.168.1.116':
          return 'http://192.168.1.116:5001';
        case '10.0.2.2':
          return 'http://10.0.2.2:5001';
        case '127.0.0.1':
          return 'http://127.0.0.1:5001';
      }
    }
  }

  return 'http://192.168.1.116:5001'; // Default fallback
};
