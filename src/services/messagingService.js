import AsyncStorage from '@react-native-async-storage/async-storage';
import { getCurrentApiUrl } from '../utils/apiInitializer';

class MessagingService {
  constructor() {
    this.baseURL = null;
    this.token = null;
    this.socket = null;
    this.initializeToken();
  }

  // Initialize token from AsyncStorage and API URL
  async initializeToken() {
    try {
      // Wait for API URL to be initialized (don't call initializeApi here)
      let attempts = 0;
      const maxAttempts = 10;
      
      while (!getCurrentApiUrl() && attempts < maxAttempts) {
        console.log('MessagingService: Waiting for API URL initialization...');
        await new Promise(resolve => setTimeout(resolve, 500)); // Wait 500ms
        attempts++;
      }
      
      if (!getCurrentApiUrl()) {
        throw new Error('API URL not available after waiting');
      }
      
      this.baseURL = getCurrentApiUrl();
      console.log('MessagingService initialized with URL:', this.baseURL);

      // Try to get token from AuthService first, then fallback to AsyncStorage
      try {
        const { serviceRegistry } = require('./serviceRegistry');
        if (serviceRegistry.isReady()) {
          const authService = serviceRegistry.getAuthService();
          if (authService && authService.getToken()) {
            this.token = authService.getToken();
            console.log('MessagingService token initialized from AuthService');
          } else {
            this.token = await AsyncStorage.getItem('auth_token');
            console.log('MessagingService token initialized from AsyncStorage');
          }
        } else {
          this.token = await AsyncStorage.getItem('auth_token');
          console.log('MessagingService token initialized from AsyncStorage (service registry not ready)');
        }
      } catch (error) {
        console.log('Could not get token from AuthService, using AsyncStorage');
        this.token = await AsyncStorage.getItem('auth_token');
      }

      // Check if token is actually valid
      if (this.token === 'null' || this.token === 'undefined' || !this.token) {
        this.token = null;
        console.log('MessagingService token initialized: missing or invalid');
      } else {
        console.log('MessagingService token initialized: exists');
      }
    } catch (error) {
      console.error('Error initializing token:', error);
      this.token = null;
    }
  }

  // Refresh token from AuthService
  async refreshToken() {
    try {
      if (serviceRegistry.isReady()) {
        const authService = serviceRegistry.getAuthService();
        if (authService && authService.getToken()) {
          this.token = authService.getToken();
          console.log('MessagingService token refreshed from AuthService');
          return true;
        }
      }
      return false;
    } catch (error) {
      console.log('Could not refresh token from AuthService');
      return false;
    }
  }

  // Update token (called when user logs in/out)
  updateToken(newToken) {
    this.token = newToken;
    console.log('MessagingService token updated:', newToken ? 'exists' : 'removed');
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

  // Get the current API URL
  async getApiUrl() {
    await this.ensureApiUrl();
    return this.baseURL;
  }

  // Helper method for API requests
  async apiRequest(endpoint, options = {}) {
    try {
      console.log('🔍 MessagingService.apiRequest called with endpoint:', endpoint);
      console.log('🔍 Current baseURL:', this.baseURL);
      console.log('🔍 Current token:', this.token ? 'exists' : 'none');
      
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

      console.log('🔍 After initialization - baseURL:', this.baseURL);
      console.log('🔍 After initialization - token:', this.token ? 'exists' : 'none');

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

      console.log('🔍 Making API request to:', url);
      console.log('🔍 Request config:', JSON.stringify({ ...config, body: options.body ? '[omitted]' : undefined }, null, 2));

      const response = await fetch(url, config);
      console.log('🔍 Response status:', response.status);
      const contentType = response.headers.get('content-type') || '';
      let data;
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        // Non-JSON (likely HTML from ngrok error). Capture snippet for diagnostics
        const text = await response.text();
        const snippet = (text || '').slice(0, 200).replace(/\s+/g, ' ').trim();
        throw new Error(`HTTP error! status: ${response.status} - Non-JSON response: ${snippet}`);
      }

      console.log('🔍 Response data:', JSON.stringify(data, null, 2));

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('❌ MessagingService API Request Error:', error);
      console.error('❌ Error details:', {
        endpoint,
        baseURL: this.baseURL,
        hasToken: !!this.token,
        errorMessage: error.message,
        errorStack: error.stack
      });
      throw error;
    }
  }

  // Initialize Socket.IO connection
  async initializeSocket() {
    try {
      if (this.socket) {
        return this.socket;
      }

      // Get current user ID from token
      const token = await AsyncStorage.getItem('auth_token');
      if (!token) {
        throw new Error('User not authenticated');
      }

      // Decode JWT to get user ID (simple decode, not verification)
      const payload = JSON.parse(atob(token.split('.')[1]));
      const userId = payload.userId;

      // Get API URL and convert to Socket.IO URL
      const apiUrl = await this.getApiUrl();
      const socketUrl = apiUrl.replace('/api', '');

      // Import socket.io-client dynamically
      const { io } = await import('socket.io-client');
      
      this.socket = io(socketUrl, {
        // Try websocket first, then fallback to polling with proper headers through ngrok
        transports: ['websocket', 'polling'],
        path: '/socket.io',
        timeout: 20000,
        withCredentials: true,
        forceNew: true,
        reconnection: true,
        reconnectionAttempts: 8,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        extraHeaders: {
          'ngrok-skip-browser-warning': 'true',
        },
        transportOptions: {
          polling: {
            extraHeaders: {
              'ngrok-skip-browser-warning': 'true',
            },
          },
        },
      });

      // Join user to their personal room
      this.socket.emit('join', userId);

      // Set up event listeners
      this.socket.on('connect', () => {
        console.log('🔌 Socket.IO connected');
      });

      this.socket.on('disconnect', () => {
        console.log('🔌 Socket.IO disconnected');
      });

      this.socket.on('connect_error', (error) => {
        console.error('🔌 Socket.IO connection error:', error);
      });

      return this.socket;
    } catch (error) {
      console.error('Failed to initialize Socket.IO:', error);
      throw error;
    }
  }

  // Get all conversations for a user
  async getConversations(userId) {
    try {
      // Check if user is authenticated
      if (!this.token) {
        throw new Error('User not authenticated. Please log in first.');
      }

      const data = await this.apiRequest('/conversations');
      
      // Handle backend response format
      if (data.data) {
        const conversationsWithId = data.data
          .filter(conv => conv && conv._id) // Filter out invalid items
          .map(conv => ({
            ...conv,
            _id: conv._id.toString(), // Ensure _id is a string
            id: conv._id.toString(), // Keep id for backward compatibility
          }));
        
        console.log('✅ Processed conversations with _id:', conversationsWithId.length);
        return conversationsWithId;
      }
      
      return data.data || [];
    } catch (error) {
      console.error('Error getting conversations:', error);
      throw new Error(`Failed to get conversations: ${error.message}`);
    }
  }

  // Get conversation by ID
  async getConversation(conversationId) {
    try {
      // Check if user is authenticated
      if (!this.token) {
        throw new Error('User not authenticated. Please log in first.');
      }

      const data = await this.apiRequest(`/conversations/${conversationId}`);
      
      // Handle backend response format
      if (data.data) {
        const conversation = data.data;
        // Ensure messages have _id
        if (conversation.messages) {
          conversation.messages = conversation.messages.map((msg, index) => ({
            ...msg,
            _id: msg._id ? msg._id.toString() : `msg-${index}`,
            id: msg._id ? msg._id.toString() : `msg-${index}`,
          }));
        }
        return conversation;
      }
      
      return data.data || null;
    } catch (error) {
      console.error('Error getting conversation:', error);
      throw new Error(`Failed to get conversation: ${error.message}`);
    }
  }

  // Get or create conversation between users for a specific food item
  async getOrCreateConversation(foodId, userId1, userId2) {
    try {
      // Check if user is authenticated
      if (!this.token) {
        throw new Error('User not authenticated. Please log in first.');
      }

      console.log('🔍 MessagingService: Creating conversation with:', { foodId, userId1, userId2 });

      const data = await this.apiRequest(`/conversations/food/${foodId}`, {
        method: 'POST',
        body: JSON.stringify({ otherUserId: userId2 })
      });

      console.log('🔍 MessagingService: API response:', JSON.stringify(data, null, 2));

      if (!data) {
        throw new Error('No response data received from server');
      }

      if (!data.data) {
        console.error('🔍 MessagingService: Response missing data property:', data);
        throw new Error('Invalid response format from server - missing data property');
      }

      return data.data;
    } catch (error) {
      console.error('Error getting/creating conversation:', error);
      throw new Error(`Failed to get or create conversation: ${error.message}`);
    }
  }

  // Send a message
  async sendMessage(conversationId, senderId, text) {
    try {
      // Check if user is authenticated
      if (!this.token) {
        throw new Error('User not authenticated. Please log in first.');
      }

      const data = await this.apiRequest(`/conversations/${conversationId}/messages`, {
        method: 'POST',
        body: JSON.stringify({ text })
      });
      return data.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw new Error(`Failed to send message: ${error.message}`);
    }
  }

  // Mark messages as read
  async markMessagesAsRead(conversationId, userId) {
    try {
      // Check if user is authenticated
      if (!this.token) {
        throw new Error('User not authenticated. Please log in first.');
      }

      await this.apiRequest(`/conversations/${conversationId}/read`, {
        method: 'PUT'
      });
      return true;
    } catch (error) {
      console.error('Error marking messages as read:', error);
      throw new Error(`Failed to mark messages as read: ${error.message}`);
    }
  }

  // Get unread message count for a user
  async getUnreadCount(userId) {
    try {
      const data = await this.apiRequest('/conversations/unread/count');
      return data.data.unreadCount;
    } catch (error) {
      throw new Error(`Failed to get unread count: ${error.message}`);
    }
  }

  // Delete conversation
  async deleteConversation(conversationId) {
    try {
      await this.apiRequest(`/conversations/${conversationId}`, {
        method: 'DELETE'
      });
      return true;
    } catch (error) {
      throw new Error(`Failed to delete conversation: ${error.message}`);
    }
  }

  // Get user by ID (this would need to be implemented in the backend)
  async getUserById(userId) {
    try {
      const data = await this.apiRequest(`/users/${userId}`);
      return data.data;
    } catch (error) {
      throw new Error(`Failed to get user: ${error.message}`);
    }
  }

  // Search conversations
  async searchConversations(userId, query) {
    try {
      const conversations = await this.getConversations(userId);
      const lowercaseQuery = query.toLowerCase();

      return conversations.filter(conv => 
        conv.foodTitle?.toLowerCase().includes(lowercaseQuery) ||
        conv.otherUser?.name?.toLowerCase().includes(lowercaseQuery) ||
        conv.messages?.some(msg => 
          msg.text.toLowerCase().includes(lowercaseQuery)
        )
      );
    } catch (error) {
      throw new Error(`Failed to search conversations: ${error.message}`);
    }
  }

  // Listen for real-time messages
  onNewMessage(callback) {
    if (this.socket) {
      this.socket.on('newMessage', callback);
    }
  }

  // Listen for food request updates
  onFoodRequest(callback) {
    if (this.socket) {
      this.socket.on('foodRequest', callback);
    }
  }

  // Remove event listeners
  offNewMessage(callback) {
    if (this.socket) {
      this.socket.off('newMessage', callback);
    }
  }

  offFoodRequest(callback) {
    if (this.socket) {
      this.socket.off('foodRequest', callback);
    }
  }

  // Update API URL (called by connection manager)
  updateApiUrl(newUrl) {
    this.baseURL = newUrl;
    console.log('MessagingService API URL updated to:', newUrl);
    
    // Reinitialize socket with new URL
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Update token (called when user logs in/out)
  updateToken(token) {
    this.token = token;
    console.log('MessagingService token updated:', token ? 'exists' : 'none');
    
    // Reinitialize socket with new token
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Check if the service is ready
  isReady() {
    return this.baseURL !== null && this.baseURL !== undefined;
  }

  // Wait for the service to be ready
  async waitForReady(maxWaitTime = 10000) {
    const startTime = Date.now();
    
    while (!this.isReady() && (Date.now() - startTime) < maxWaitTime) {
      console.log('⏳ MessagingService waiting to be ready...');
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    if (!this.isReady()) {
      throw new Error('MessagingService failed to initialize within timeout');
    }
    
    console.log('✅ MessagingService is ready');
    return true;
  }

  // Cleanup socket connection
  cleanup() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

// Create and export singleton instance
const messagingService = new MessagingService();

export { messagingService };
