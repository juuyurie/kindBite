// Service Registry - Provides access to initialized service instances
import { messagingService } from './messagingService';

class ServiceRegistry {
  constructor() {
    this.authService = null;
    this.foodService = null;
    this.communityService = null;
    this.messagingService = messagingService;
    this.isInitialized = false;
    this.initializationPromise = null; // Cache initialization promise
  }

  // Initialize the registry with service instances
  async initialize(authService, foodService, communityService) {
    // Prevent multiple initializations
    if (this.initializationPromise) {
      return this.initializationPromise;
    }

    this.initializationPromise = this._performInitialization(authService, foodService, communityService);
    return this.initializationPromise;
  }

  async _performInitialization(authService, foodService, communityService) {
    this.authService = authService;
    this.foodService = foodService;
    this.communityService = communityService;
    this.isInitialized = true;
    console.log('✅ Service registry initialized with messaging service');
  }

  // Get auth service instance
  getAuthService() {
    if (!this.isInitialized) {
      throw new Error('Service registry not initialized. Services are not ready yet.');
    }
    return this.authService;
  }

  // Get food service instance
  getFoodService() {
    if (!this.isInitialized) {
      throw new Error('Service registry not initialized. Services are not ready yet.');
    }
    return this.foodService;
  }

  // Get community service instance
  getCommunityService() {
    if (!this.isInitialized) {
      throw new Error('Service registry not initialized. Services are not ready yet.');
    }
    return this.communityService;
  }

  // Get messaging service instance
  getMessagingService() {
    if (!this.isInitialized) {
      throw new Error('Service registry not initialized. Services are not ready yet.');
    }
    return this.messagingService;
  }

  // Check if registry is initialized
  isReady() {
    return this.isInitialized;
  }
}

// Create and export singleton instance
const serviceRegistry = new ServiceRegistry();

export { serviceRegistry };
