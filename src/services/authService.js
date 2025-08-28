import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_CONFIG } from '../config/api';

class AuthService {
  constructor() {
    this.baseURL = null;
    this.token = null;
    this.user = null;
    this.initializeAuth();
  }

  // Initialize auth state from AsyncStorage and API URL
  async initializeAuth() {
    try {
      console.log('🔍 AuthService: Starting initialization...');
      
      // Wait for API URL to be initialized
      let attempts = 0;
      const maxAttempts = 20; // Increased attempts
      
      while (attempts < maxAttempts) {
        const apiUrl = await API_CONFIG.getCurrentApiUrl();
        if (apiUrl) {
          this.baseURL = apiUrl;
          console.log('✅ AuthService initialized with URL:', this.baseURL);
          break;
        }
        
        console.log(`⏳ AuthService: Waiting for API URL initialization... (attempt ${attempts + 1}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        attempts++;
      }
      
      if (!this.baseURL) {
        console.error('❌ AuthService: API URL not available after waiting');
        throw new Error('API URL not available after waiting');
      }

      const [token, user] = await Promise.all([
        AsyncStorage.getItem('auth_token'),
        AsyncStorage.getItem('user')
      ]);
      
      console.log('🔍 AuthService: Loaded from AsyncStorage:', {
        hasToken: !!token,
        hasUser: !!user,
        tokenLength: token ? token.length : 0,
        userData: user ? JSON.parse(user) : null
      });
      
      if (token && user) {
        this.token = token;
        this.user = this.normalizeUserData(JSON.parse(user));
        console.log('✅ AuthService: Restored user session:', {
          userId: this.user._id || this.user.id,
          email: this.user.email
        });
      } else {
        console.log('ℹ️ AuthService: No stored session found');
      }
    } catch (error) {
      console.error('Error initializing auth:', error);
    }
  }

  // Ensure API URL is available before making requests
  async ensureApiUrl() {
    if (!this.baseURL) {
      await this.initializeAuth();
    }
    
    // Double-check if we still don't have a URL
    if (!this.baseURL) {
      throw new Error('API URL not available. Please check your connection.');
    }
  }

  // Helper method for API requests
  async apiRequest(endpoint, options = {}) {
    // Ensure we have a valid API URL
    await this.ensureApiUrl();
    
    const url = `${this.baseURL}${endpoint}`;
    console.log('🔍 AuthService making request to:', url);
    console.log('🔍 AuthService baseURL:', this.baseURL);
    
    const config = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true', // Required for ngrok to work properly with React Native
        ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
        ...options.headers
      },
      ...(options.body && { body: options.body }),
      ...options
    };

    const maxRetries = 2;
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        console.log(`Making API request to: ${url} (attempt ${attempt + 1}/${maxRetries + 1})`);
        console.log('Request config:', config);
        
        // Add timeout to prevent hanging requests
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout
        
        let response;
        try {
          response = await fetch(url, { ...config, signal: controller.signal });
          clearTimeout(timeoutId);
        } catch (fetchError) {
          clearTimeout(timeoutId);
                  if (fetchError.name === 'AbortError') {
          throw new Error('Request timed out after 30 seconds');
        }
          throw fetchError;
        }
        
        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));
        
        // Check content type to ensure we're getting JSON
        const contentType = response.headers.get('content-type');
        console.log('Content-Type:', contentType);
        
        if (!contentType || !contentType.includes('application/json')) {
          console.warn('⚠️ Response is not JSON, content-type:', contentType);
        }
        
        // Check if response is OK before trying to parse JSON
        if (!response.ok) {
          let errorMessage = `HTTP error! status: ${response.status}`;
          
          // Create separate clones for JSON and text parsing to avoid "Already read" errors
          const jsonClone = response.clone();
          const textClone = response.clone();
          
          try {
            const errorData = await jsonClone.json();
            errorMessage = errorData.message || errorData.error || errorMessage;
          } catch (parseError) {
            console.log('JSON parse error for error response:', parseError);
            try {
              const errorText = await textClone.text();
              console.log('Error response text:', errorText);
              if (errorText && errorText.length < 300) {
                errorMessage = `Server error: ${errorText}`;
              }
            } catch (textError) {
              console.log('Text parse error:', textError);
              errorMessage = response.statusText || errorMessage;
            }
          }
          
          throw new Error(errorMessage);
        }
        
        // Only try to parse JSON if response is OK
        const data = await response.json();
        return data;
      } catch (error) {
        lastError = error;
        console.error(`API Request Error (attempt ${attempt + 1}):`, error);
        
        // If this is not the last attempt and it's a network error, retry
        if (attempt < maxRetries && (
          error.name === 'TypeError' || 
          error.message.includes('Network request failed') ||
          error.message.includes('fetch') ||
          error.message.includes('JSON Parse error')
        )) {
          console.log(`Retrying in ${(attempt + 1) * 1000}ms...`);
          await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 1000));
          continue;
        }
        
        break;
      }
    }
    
    throw lastError;
  }

  // Register a new user
  async register(userData) {
    try {
      const data = await this.apiRequest('/users/register', {
        method: 'POST',
        body: JSON.stringify(userData)
      });

      // Save authentication data
      this.token = data.token;
      this.user = data.data;
      await Promise.all([
        AsyncStorage.setItem('auth_token', data.token),
        AsyncStorage.setItem('user', JSON.stringify(data.data))
      ]);

      return {
        user: data.data,
        token: data.token
      };
    } catch (error) {
      throw new Error(`Registration failed: ${error.message}`);
    }
  }

  // Login user
  async login(email, password) {
    try {
      console.log('🔍 Login attempt with:', { email, password });
      const data = await this.apiRequest('/users/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      console.log('🔍 Login response received:', data);

      // Ensure user data has consistent ID field
      const userData = this.normalizeUserData(data.data);

      console.log('🔍 Processed user data:', userData);
      console.log('🔍 User ID fields:', { _id: userData._id, id: userData.id });
      console.log('🔍 User avatar field:', userData.avatar);
      console.log('🔍 User avatar type:', typeof userData.avatar);

      // Save authentication data
      this.token = data.token;
      this.user = userData;
      
      console.log('🔍 Storing in AsyncStorage...');
      await Promise.all([
        AsyncStorage.setItem('auth_token', data.token),
        AsyncStorage.setItem('user', JSON.stringify(userData))
      ]);
      
      console.log('🔍 Data stored successfully');
      console.log('🔍 Auth service state after login:', {
        token: this.token ? 'Present' : 'Missing',
        user: this.user ? 'Present' : 'Missing',
        userId: this.user?._id || this.user?.id
      });

      // Notify other services of token change
      this.notifyTokenChange(data.token);

      console.log('✅ User logged in successfully:', { userId: userData._id || userData.id });

      return {
        user: userData,
        token: data.token
      };
    } catch (error) {
      console.error('❌ Login failed:', error);
      throw new Error(`Login failed: ${error.message}`);
    }
  }

  // Get current user profile
  async getProfile() {
    try {
      const data = await this.apiRequest('/users/profile');
      const userData = this.normalizeUserData(data.data);
      
      // Ensure user data has consistent ID field
      if (userData._id && !userData.id) {
        userData.id = userData._id; // Add id field for backward compatibility
      }
      
      // Update stored user data
      this.user = userData;
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      return userData;
    } catch (error) {
      console.error('❌ AuthService: Error in getProfile:', error);
      throw new Error(`Failed to get profile: ${error.message}`);
    }
  }

  // Update user profile
  async updateProfile(updates) {
    try {
      const data = await this.apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify(updates)
      });

      // Ensure user data has consistent ID field
      const userData = this.normalizeUserData(data.data);

      // Update stored user data
      this.user = userData;
      await AsyncStorage.setItem('user', JSON.stringify(userData));

      return userData;
    } catch (error) {
      throw new Error(`Failed to update profile: ${error.message}`);
    }
  }

  // Upload/update profile picture
  async uploadProfilePicture(base64Image) {
    try {
      await this.ensureApiUrl();

      const payload = { profilePicture: base64Image };
      const data = await this.apiRequest('/users/profile/picture', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      const userData = this.normalizeUserData(data.data);

      this.user = userData;
      await AsyncStorage.setItem('user', JSON.stringify(userData));

      return userData;
    } catch (error) {
      throw new Error(`Failed to upload profile picture: ${error.message}`);
    }
  }

  // Logout user
  async logout() {
    this.token = null;
    this.user = null;
    await Promise.all([
      AsyncStorage.removeItem('auth_token'),
      AsyncStorage.removeItem('user')
    ]);

    // Notify other services of token removal
    this.notifyTokenChange(null);
  }

  // Notify other services of token change
  notifyTokenChange(newToken) {
    try {
      // Import serviceRegistry here to avoid circular dependencies
      const { serviceRegistry } = require('./serviceRegistry');
      
      if (serviceRegistry.isReady()) {
        const foodService = serviceRegistry.getFoodService();
        if (foodService && foodService.updateToken) {
          foodService.updateToken(newToken);
          console.log('✅ Notified FoodService of token change');
        }
        
        const communityService = serviceRegistry.getCommunityService();
        if (communityService && communityService.updateToken) {
          communityService.updateToken(newToken);
          console.log('✅ Notified CommunityService of token change');
        }

        const messagingService = serviceRegistry.getMessagingService();
        if (messagingService && messagingService.updateToken) {
          messagingService.updateToken(newToken);
          console.log('✅ Notified MessagingService of token change');
        }
      }
    } catch (error) {
      console.log('Could not notify services of token change:', error.message);
    }
  }

  // Check if user is authenticated
  isAuthenticated() {
    return !!this.token && !!this.user;
  }

  // Get current user
  getCurrentUser() {
    console.log('🔍 getCurrentUser called');
    console.log('🔍 Auth service state:', {
      hasToken: !!this.token,
      hasUser: !!this.user,
      userData: this.user
    });
    
    if (!this.user) {
      console.warn('⚠️ getCurrentUser called but no user data available');
      return null;
    }
    
    // Ensure user has both _id and id fields for compatibility
    const user = this.normalizeUserData({ ...this.user });
    
    console.log('🔍 getCurrentUser returning:', { 
      userId: user._id || user.id, 
      hasId: !!user.id, 
      has_id: !!user._id,
      hasAvatar: !!user.avatar,
      fullUser: user
    });
    return user;
  }

  // Get token
  getToken() {
    return this.token;
  }

  // Update API URL when it changes
  updateApiUrl(newUrl) {
    this.baseURL = newUrl;
    console.log('AuthService API URL updated to:', newUrl);
  }

  // Get current API URL for debugging
  getCurrentApiUrl() {
    return this.baseURL;
  }

  // Normalize user data for consistent fields
  normalizeUserData(userData) {
    if (!userData || typeof userData !== 'object') return userData;

    const normalized = { ...userData };

    // Ensure both id and _id
    if (normalized._id && !normalized.id) {
      normalized.id = normalized._id;
    } else if (normalized.id && !normalized._id) {
      normalized._id = normalized.id;
    }

    // Ensure avatar field exists, mapping from profilePicture if needed
    if (!normalized.avatar && normalized.profilePicture) {
      normalized.avatar = normalized.profilePicture;
    }
    // Also keep profilePicture in sync if only avatar exists
    if (normalized.avatar && !normalized.profilePicture) {
      normalized.profilePicture = normalized.avatar;
    }

    return normalized;
  }


}

// Export the class instead of an instance
export { AuthService };
