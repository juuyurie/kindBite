import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApi, getCurrentApiUrl } from '../utils/apiInitializer';
import { serviceRegistry } from '../services/serviceRegistry';

class FoodService {
  constructor() {
    this.baseURL = null;
    this.token = null;
    this.cache = new Map(); // Add caching
    this.cacheTimeout = 30000; // 30 seconds cache timeout
    this.initializeToken();
  }

  // Cache management methods
  _getCacheKey(endpoint, params = '') {
    return `${endpoint}${params ? `?${params}` : ''}`;
  }

  _getFromCache(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  _setCache(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  _clearCache() {
    this.cache.clear();
  }

  // Update token (called when user logs in/out)
  updateToken(newToken) {
    this.token = newToken;
    console.log('FoodService token updated:', newToken ? 'exists' : 'removed');
  }

  // Initialize token from AsyncStorage and API URL
  async initializeToken() {
    try {
      // Wait for API URL to be initialized (don't call initializeApi here)
      let attempts = 0;
      const maxAttempts = 10;
      
      while (!getCurrentApiUrl() && attempts < maxAttempts) {
        console.log('Waiting for API URL initialization...');
        await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms
        attempts++;
      }
      
      if (!getCurrentApiUrl()) {
        throw new Error('API URL not available after waiting');
      }
      
      this.baseURL = getCurrentApiUrl();
      console.log('FoodService initialized with URL:', this.baseURL);

      // Try to get token from AuthService first, then fallback to AsyncStorage
      try {
        if (serviceRegistry.isReady()) {
          const authService = serviceRegistry.getAuthService();
          if (authService && authService.getToken()) {
            this.token = authService.getToken();
            console.log('FoodService token initialized from AuthService');
          } else {
            this.token = await AsyncStorage.getItem('auth_token');
            console.log('FoodService token initialized from AsyncStorage');
          }
        } else {
          this.token = await AsyncStorage.getItem('auth_token');
          console.log('FoodService token initialized from AsyncStorage (service registry not ready)');
        }
      } catch (error) {
        console.log('Could not get token from AuthService, using AsyncStorage');
        this.token = await AsyncStorage.getItem('auth_token');
      }

      // Check if token is actually valid
      if (this.token === 'null' || this.token === 'undefined' || !this.token) {
        this.token = null;
        console.log('FoodService token initialized: missing or invalid');
      } else {
        console.log('FoodService token initialized: exists');
      }
    } catch (error) {
      console.error('Error initializing token:', error);
      this.token = null;
    }
  }

  // Ensure API URL is available before making requests
  async ensureApiUrl() {
    if (!this.baseURL) {
      await this.initializeToken();
    }
    
    // Double-check if we still don't have a URL
    if (!this.baseURL) {
      throw new Error('API URL not available. Please check your connection.');
    }
  }

  // Refresh token from AuthService
  async refreshToken() {
    try {
      if (serviceRegistry.isReady()) {
        const authService = serviceRegistry.getAuthService();
        if (authService && authService.getToken()) {
          this.token = authService.getToken();
          console.log('FoodService token refreshed from AuthService');
          return true;
        }
      }
      return false;
    } catch (error) {
      console.log('Could not refresh token from AuthService');
      return false;
    }
  }

  // Helper method for API requests
  async apiRequest(endpoint, options = {}) {
    // Ensure we have a valid API URL
    await this.ensureApiUrl();
    
    // Ensure we have the latest token
    if (!this.token) {
      await this.initializeToken();
    }

    // Try to refresh token from AuthService before making request
    if (this.token) {
      await this.refreshToken();
    }

    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(this.token && this.token !== 'null' && this.token !== 'undefined' && { 'Authorization': `Bearer ${this.token}` }),
        ...options.headers
      },
      ...(options.body && { body: options.body }),
      ...options
    };

    try {
      console.log('Making API request to:', url);
      console.log('Request config:', JSON.stringify({ ...config, body: options.body ? '[omitted]' : undefined }, null, 2));

      // Add a timeout to avoid hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout (images are now compressed!)

      let response;
      try {
        response = await fetch(url, { ...config, signal: controller.signal });
        clearTimeout(timeoutId);
      } catch (fetchError) {
        clearTimeout(timeoutId);
        if (fetchError.name === 'AbortError') {
          throw new Error('Request timed out after 15 seconds');
        }
        throw fetchError;
      }

      console.log('Response status:', response.status);
      console.log('Response headers:', Object.fromEntries(response.headers.entries()))

      // If not OK, try to extract server message safely (avoid "Already read")
      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        const jsonClone = response.clone();
        const textClone = response.clone();
        try {
          const errorData = await jsonClone.json();
          console.log('Backend error response:', errorData);
          // Common validation shape: { errors: [{ msg, path, value }, ...] }
          if (Array.isArray(errorData?.errors) && errorData.errors.length > 0) {
            const msgs = errorData.errors
              .map((e) => e?.msg || e?.message || `${e?.path || 'field'} invalid`)
              .slice(0, 5) // cap to avoid huge alerts
              .join('; ');
            errorMessage = `${errorMessage} - ${msgs}`;
          } else {
            const serverMsg = errorData.message || errorData.error;
            errorMessage = serverMsg ? `${errorMessage} - ${serverMsg}` : errorMessage;
          }
        } catch (parseError) {
          try {
            const errorText = await textClone.text();
            console.log('Backend error text:', errorText);
            if (errorText) {
              const snippet = errorText.slice(0, 300).replace(/\s+/g, ' ').trim();
              errorMessage = `${errorMessage} - ${snippet}`;
            }
          } catch {}
        }
        throw new Error(`${errorMessage} @ ${url}`);
      }

      // OK => parse JSON
      const data = await response.json();
      console.log('Response data:', data);
      return data;
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // Get all available food items
  async getAllFoods() {
    try {
      await this.ensureApiUrl();
      
      // Check cache first
      const cacheKey = this._getCacheKey('foods');
      const cachedFoods = this._getFromCache(cacheKey);
      if (cachedFoods) {
        console.log('🍽️ Returning cached foods:', cachedFoods.length);
        return cachedFoods;
      }

      console.log('🍽️ Fetching foods from API...');
      const response = await this.apiRequest('/foods');
      
      if (response && response.data && Array.isArray(response.data)) {
        // Cache the response
        this._setCache(cacheKey, response.data);
        console.log('🍽️ Foods cached for future use');
        return response.data;
      } else if (response && Array.isArray(response)) {
        // Handle case where response is directly an array
        this._setCache(cacheKey, response);
        console.log('🍽️ Foods cached for future use');
        return response;
      } else {
        console.warn('⚠️ Unexpected response format for foods:', response);
        return [];
      }
    } catch (error) {
      console.error('❌ Error fetching all foods:', error);
      throw error;
    }
  }

  // Get food by ID
  async getFoodById(id) {
    try {
      const data = await this.apiRequest(`/foods/${id}`);
      return data.data;
    } catch (error) {
      throw new Error(`Failed to get food: ${error.message}`);
    }
  }

  // Create new food listing
  async createFood(foodData) {
    try {
      const data = await this.apiRequest('/foods', {
        method: 'POST',
        body: JSON.stringify(foodData)
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to create food: ${error.message}`);
    }
  }

  // Update food listing
  async updateFood(id, updates) {
    try {
      const data = await this.apiRequest(`/foods/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updates)
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to update food: ${error.message}`);
    }
  }

  // Delete food listing
  async deleteFood(id) {
    try {
      await this.apiRequest(`/foods/${id}`, {
        method: 'DELETE'
      });
      return true;
    } catch (error) {
      throw new Error(`Failed to delete food: ${error.message}`);
    }
  }

  // Request food
  async requestFood(foodId, message) {
    try {
      const data = await this.apiRequest(`/foods/${foodId}/request`, {
        method: 'POST',
        body: JSON.stringify({ message })
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to request food: ${error.message}`);
    }
  }

  // Accept food request
  async acceptRequest(foodId, requestId, responseMessage = null) {
    try {
      const body = {};
      if (responseMessage) {
        body.responseMessage = responseMessage;
      }
      
      const data = await this.apiRequest(`/foods/${foodId}/requests/${requestId}/accept`, {
        method: 'PUT',
        body: JSON.stringify(body)
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to accept request: ${error.message}`);
    }
  }

  // Reject food request
  async rejectRequest(foodId, requestId, responseMessage = null) {
    try {
      const body = {};
      if (responseMessage) {
        body.responseMessage = responseMessage;
      }
      
      const data = await this.apiRequest(`/foods/${foodId}/requests/${requestId}/reject`, {
        method: 'PUT',
        body: JSON.stringify(body)
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to reject request: ${error.message}`);
    }
  }

  // Cancel food request
  async cancelRequest(foodId, requestId) {
    try {
      const data = await this.apiRequest(`/foods/${foodId}/requests/${requestId}/cancel`, {
        method: 'PUT'
      });
      return data.data;
    } catch (error) {
      throw new Error(`Failed to cancel request: ${error.message}`);
    }
  }

  // Get foods by user
  async getFoodsByUser(userId) {
    try {
      // Prefer robust approach: fetch all and filter client-side to avoid server 500s
      const all = await this.getAllFoods();
      const filtered = (all || []).filter((f) => {
        const ownerId = f?.owner?._id || f?.ownerId || f?.userId || f?.postedBy || f?.createdBy;
        // Support owner as string or object
        if (typeof ownerId === 'object' && ownerId?._id) return ownerId._id === userId;
        return ownerId === userId;
      });
      return filtered;
    } catch (error) {
      throw new Error(`Failed to get user foods: ${error.message}`);
    }
  }

  // Get food requests for a user (as owner)
  async getFoodRequestsAsOwner(userId) {
    try {
      const data = await this.apiRequest(`/foods/requests/owner/${userId}`);
      return data.data;
    } catch (error) {
      throw new Error(`Failed to get owner requests: ${error.message}`);
    }
  }

  // Get food requests for a user (as requester)
  async getFoodRequestsAsRequester(userId) {
    try {
      const data = await this.apiRequest(`/foods/requests/requester/${userId}`);
      return data.data;
    } catch (error) {
      throw new Error(`Failed to get requester requests: ${error.message}`);
    }
  }

  // Get all food requests for a user (both as owner and requester)
  async getFoodRequests(type = 'all') {
    try {
      // Get current user from auth service instead of manually decoding JWT
      if (!serviceRegistry.isReady()) {
        throw new Error('Service registry not ready');
      }
      
      const authService = serviceRegistry.getAuthService();
      const currentUser = authService.getCurrentUser();
      
      if (!currentUser || !currentUser._id) {
        throw new Error('User not authenticated or user ID not available');
      }

      const userId = currentUser._id;

      if (type === 'owner' || type === 'all') {
        const ownerRequests = await this.getFoodRequestsAsOwner(userId);
        if (type === 'owner') return ownerRequests;
        
        const requesterRequests = await this.getFoodRequestsAsRequester(userId);
        return [...ownerRequests, ...requesterRequests];
      } else if (type === 'requester') {
        return await this.getFoodRequestsAsRequester(userId);
      } else {
        throw new Error('Invalid request type');
      }
    } catch (error) {
      throw new Error(`Failed to get food requests: ${error.message}`);
    }
  }

  // Search foods by category or location
  async searchFoods(query) {
    try {
      const data = await this.apiRequest(`/foods/search?q=${encodeURIComponent(query)}`);
      return data.data;
    } catch (error) {
      throw new Error(`Failed to search foods: ${error.message}`);
    }
  }

  // Update token when user logs in/out
  async updateToken(token) {
    this.token = token;
  }

  // Update API URL when it changes
  updateApiUrl(newUrl) {
    this.baseURL = newUrl;
    console.log('FoodService API URL updated to:', newUrl);
  }
}

// Export the class instead of an instance
export { FoodService };
