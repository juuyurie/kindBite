import { testBackendConnection, updateDevApiUrl } from '../config/api';
import { initializeApi, forceReinitialize } from '../utils/apiInitializer';
// Import the classes instead of instances
import { AuthService } from './authService';
import { FoodService } from './foodService';
import CommunityService from './communityService';
import { messagingService } from './messagingService';
import { serviceRegistry } from './serviceRegistry';

class ConnectionManager {
  constructor() {
    this.isConnected = false;
    this.connectionAttempts = 0;
    this.maxRetries = 3;
    this.retryDelay = 2000; // 2 seconds
    this.healthCheckInterval = null;
    this.onConnectionChange = null;
    this.services = []; // Track services that need URL updates
    this.consecutiveFailures = 0;
    this.maxConsecutiveFailures = 5;
    this.authService = null;
    this.foodService = null;
    this.communityService = null;
  }

  // Register a service for URL updates
  registerService(service) {
    if (service && service.updateApiUrl) {
      this.services.push(service);
      console.log('Service registered for URL updates:', service.constructor.name);
    }
  }

  // Notify all services of URL change
  notifyServicesOfUrlChange(newUrl) {
    this.services.forEach(service => {
      try {
        service.updateApiUrl(newUrl);
      } catch (error) {
        console.error('Failed to update service URL:', error);
      }
    });
  }

  // Initialize connection manager
  async initialize() {
    try {
      console.log('🔌 Initializing connection manager...');
      
      // Initialize API URL FIRST
      const newUrl = await initializeApi();
      
      // Create service instances AFTER API is initialized
      this.authService = new AuthService();
      this.foodService = new FoodService();
      this.communityService = new CommunityService();
      
      // Initialize the auth service to load user data from AsyncStorage
      await this.authService.initializeAuth();
      
      // Initialize service registry
      serviceRegistry.initialize(this.authService, this.foodService, this.communityService);
      
      // Register services
      this.registerService(this.authService);
      this.registerService(this.foodService);
      this.registerService(this.communityService);
      this.registerService(messagingService);
      
      // Notify services of the new URL
      this.notifyServicesOfUrlChange(newUrl);
      
      // Wait for messagingService to be ready
      try {
        await messagingService.waitForReady();
        console.log('✅ MessagingService is ready');
      } catch (error) {
        console.warn('⚠️ MessagingService initialization warning:', error.message);
      }
      
      // Test initial connection
      await this.testConnection();
      
      // Start health monitoring
      this.startHealthMonitoring();
      
      console.log('✅ Connection manager initialized');
    } catch (error) {
      console.error('❌ Failed to initialize connection manager:', error);
      await this.attemptReconnection();
    }
  }

  // Test current connection
  async testConnection() {
    try {
      const isConnected = await testBackendConnection();
      this.updateConnectionStatus(isConnected);
      
      if (isConnected) {
        this.consecutiveFailures = 0; // Reset failure counter
      } else {
        this.consecutiveFailures++;
      }
      
      return isConnected;
    } catch (error) {
      console.error('Connection test failed:', error);
      this.consecutiveFailures++;
      this.updateConnectionStatus(false);
      return false;
    }
  }

  // Update connection status and notify listeners
  updateConnectionStatus(isConnected) {
    const wasConnected = this.isConnected;
    this.isConnected = isConnected;
    
    if (wasConnected !== isConnected) {
      console.log(`🔌 Connection status changed: ${isConnected ? 'Connected' : 'Disconnected'}`);
      
      if (this.onConnectionChange) {
        this.onConnectionChange(isConnected);
      }
    }
  }

  // Attempt to reconnect
  async attemptReconnection() {
    if (this.connectionAttempts >= this.maxRetries) {
      console.log('❌ Max reconnection attempts reached');
      return false;
    }

    this.connectionAttempts++;
    console.log(`🔄 Attempting reconnection (${this.connectionAttempts}/${this.maxRetries})...`);

    try {
              // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, this.retryDelay));
        
        let newUrl; // Declare newUrl here, outside the if/else blocks
        
              // If we have many consecutive failures, force reinitialization
      if (this.consecutiveFailures >= this.maxConsecutiveFailures) {
        console.log('🔄 Many consecutive failures, forcing API reinitialization...');
        newUrl = await forceReinitialize();
        this.consecutiveFailures = 0; // Reset counter
      } else {
        // Try to reinitialize API URL normally
        newUrl = await initializeApi();
      }
        
        // Notify services of the new URL
        this.notifyServicesOfUrlChange(newUrl);
      
      // Test connection
      const isConnected = await this.testConnection();
      
      if (isConnected) {
        console.log('✅ Reconnection successful!');
        this.connectionAttempts = 0; // Reset counter
        return true;
      } else {
        console.log('❌ Reconnection failed, will retry...');
        return await this.attemptReconnection();
      }
    } catch (error) {
      console.error('Reconnection attempt failed:', error);
      return await this.attemptReconnection();
    }
  }

  // Start health monitoring
  startHealthMonitoring() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }

    // Check connection health every 30 seconds
    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.testConnection();
        
        // If disconnected, attempt reconnection
        if (!this.isConnected) {
          console.log('🔄 Health check detected disconnection, attempting reconnection...');
          await this.attemptReconnection();
        }
      } catch (error) {
        console.error('Health check failed:', error);
      }
    }, 30000); // 30 seconds
  }

  // Stop health monitoring
  stopHealthMonitoring() {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = null;
    }
  }

  // Manually update API URL
  async updateApiUrl(newUrl) {
    try {
      console.log(`🔄 Updating API URL to: ${newUrl}`);
      
      // Update the API configuration
      updateDevApiUrl(newUrl);
      
      // Reinitialize connection
      await this.initialize();
      
      return true;
    } catch (error) {
      console.error('Failed to update API URL:', error);
      return false;
    }
  }

  // Get current connection status
  getConnectionStatus() {
    return {
      isConnected: this.isConnected,
      connectionAttempts: this.connectionAttempts,
      maxRetries: this.maxRetries,
      consecutiveFailures: this.consecutiveFailures
    };
  }

  // Debug connection issues
  async debugConnection() {
    try {
      const { debugBackendConnection } = await import('../utils/backendDebugger');
      await debugBackendConnection();
    } catch (error) {
      console.error('Failed to run debug:', error);
    }
  }

  // Set connection change callback
  setConnectionChangeCallback(callback) {
    this.onConnectionChange = callback;
  }

  // Cleanup
  cleanup() {
    this.stopHealthMonitoring();
    this.onConnectionChange = null;
    this.services = [];
  }
}

// Create and export singleton instance
const connectionManager = new ConnectionManager();

export { connectionManager };