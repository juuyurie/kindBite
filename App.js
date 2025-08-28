import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { View, Text, ActivityIndicator, Alert } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { loadFonts } from './src/utils/fontLoader';
import { Colors } from './src/utils/constants';
import { connectionManager } from './src/services/connectionManager';
import { serviceRegistry } from './src/services/serviceRegistry';

const App = () => {
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [isConnecting, setIsConnecting] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState({ isConnected: false });
  const [servicesReady, setServicesReady] = useState(false);

  // Memoize connection status callback to prevent recreation
  const handleConnectionChange = useCallback((isConnected) => {
    setConnectionStatus({ isConnected });
    
    if (!isConnected) {
      Alert.alert(
        'Connection Lost',
        'Lost connection to backend. Attempting to reconnect...',
        [{ text: 'OK' }]
      );
    }
  }, []);

  // Memoize loading text to prevent recreation
  const loadingText = useMemo(() => {
    if (!fontsLoaded) return 'Loading KindBite...';
    if (!servicesReady) return 'Initializing services...';
    return 'Connecting to backend...';
  }, [fontsLoaded, servicesReady]);

  useEffect(() => {
    let isMounted = true;
    
    const initializeApp = async () => {
      try {
        // Load fonts
        await loadFonts();
        if (isMounted) setFontsLoaded(true);

        // Initialize connection manager
        console.log('🔌 Initializing backend connection...');
        await connectionManager.initialize();
        
        // Wait for service registry to be ready with timeout
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max wait
        
        while (!serviceRegistry.isReady() && attempts < maxAttempts && isMounted) {
          console.log('⏳ Waiting for service registry to be ready...');
          await new Promise(resolve => setTimeout(resolve, 100));
          attempts++;
        }
        
        if (isMounted) {
          setServicesReady(true);
        }
        
        // Set up connection status monitoring
        connectionManager.setConnectionChangeCallback(handleConnectionChange);

        // Get initial connection status
        if (isMounted) {
          setConnectionStatus(connectionManager.getConnectionStatus());
          setIsConnecting(false);
        }
        
        console.log('✅ App initialization complete');
      } catch (error) {
        console.error('❌ App initialization failed:', error);
        if (isMounted) {
          setFontsLoaded(true); // Continue anyway
          setIsConnecting(false);
          // Even if connection fails, try to set services as ready if they exist
          if (serviceRegistry.isReady()) {
            setServicesReady(true);
          }
        }
      }
    };

    initializeApp();

    // Cleanup on unmount
    return () => {
      isMounted = false;
      connectionManager.cleanup();
    };
  }, [handleConnectionChange]);

  // Show loading screen while fonts are loading, connecting, or services aren't ready
  if (!fontsLoaded || isConnecting || !servicesReady) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: Colors.background }}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={{ marginTop: 16, color: Colors.gray }}>
            {loadingText}
          </Text>
          {isConnecting && (
            <Text style={{ marginTop: 8, color: Colors.textSecondary, fontSize: 12 }}>
              {connectionStatus.isConnected ? 'Connected' : 'Connecting...'}
            </Text>
          )}
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <AppNavigator servicesReady={servicesReady} />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
};

export default App;

