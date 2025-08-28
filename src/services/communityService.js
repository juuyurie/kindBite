import { API_CONFIG } from '../config/api';

class CommunityService {
  constructor() {
    this.baseURL = null;
    this.token = null;
    this.initializeService();
  }

  async initializeService() {
    try {
      this.baseURL = await API_CONFIG.getCurrentApiUrl();
      console.log('CommunityService initialized with URL:', this.baseURL);
    } catch (error) {
      console.error('Error initializing CommunityService:', error);
    }
  }

  // Set authentication token
  setAuthToken(token) {
    this.token = token;
  }

  // Update token (called when user logs in/out)
  updateToken(newToken) {
    this.token = newToken;
    console.log('CommunityService token updated:', newToken ? 'exists' : 'removed');
  }

  // Helper method for API requests
  async apiRequest(endpoint, options = {}) {
    if (!this.baseURL) {
      await this.initializeService();
    }

    const url = `${this.baseURL}${endpoint}`;
    
    const config = {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true',
        ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
        ...options.headers
      },
      ...(options.body && { body: options.body }),
      ...options
    };

    try {
      console.log('Making community API request to:', url);
      const response = await fetch(url, config);
      
      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch (parseError) {
          try {
            const errorText = await response.text();
            if (errorText && errorText.length < 200) {
              errorMessage = `Server error: ${errorText}`;
            }
          } catch (textError) {
            errorMessage = response.statusText || errorMessage;
          }
        }
        
        // For 404 errors, throw a specific error that can be caught
        if (response.status === 404) {
          const notFoundError = new Error(`Endpoint not found: ${endpoint}`);
          notFoundError.name = 'NotFoundError';
          notFoundError.status = 404;
          throw notFoundError;
        }
        
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Community API Request Error:', error);
      throw error;
    }
  }

  // ===== EVENTS =====

  // Get all community events
  async getEvents() {
    try {
      const response = await this.apiRequest('/community/events');
      
      // Handle advancedDP backend response format
      if (response.success && response.data) {
        // Ensure each event has _id for React Native keys and validate data
        const eventsWithId = response.data
          .filter(event => event && event._id) // Filter out invalid items
          .map((event, index) => {
            // Ensure _id is a string and unique
            const eventId = event._id ? event._id.toString() : `fallback-${index}`;
            return {
              ...event,
              _id: eventId, // Ensure _id is a string
              id: eventId, // Keep id for backward compatibility
              // Ensure required fields have fallbacks
              title: event.title || 'Untitled Event',
              description: event.description || 'No description available',
              category: event.category || 'General',
              location: event.location || 'Location TBD',
              date: event.date || null,
              time: event.time || 'TBD',
              attendeeCount: event.attendeeCount || 0,
              maxAttendees: event.maxAttendees || '∞',
              isJoined: event.isJoined || false,
              image: event.image || null,
              organizer: event.organizer || { name: 'Unknown Organizer' }
            };
          });
        
        console.log('✅ Processed events with _id:', eventsWithId.length);
        console.log('🔍 First event _id:', eventsWithId[0]?._id);
        return eventsWithId;
      }
      
      // Fallback for other response formats
      return response.data || [];
    } catch (error) {
      console.error('Failed to fetch events:', error);
      
      // For any errors, return empty array since we want backend-only events
      console.log('🔄 Backend error, returning empty events array');
      return [];
    }
  }

  // Create a new event
  async createEvent(eventData) {
    try {
      const response = await this.apiRequest('/community/events', {
        method: 'POST',
        body: JSON.stringify(eventData)
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create event:', error);
      
      // If endpoint doesn't exist, create a mock event for development
      if (error.name === 'NotFoundError' || error.message.includes('Not Found')) {
        console.log('🔄 Endpoint not found, creating mock event for development');
        const mockEvent = {
          ...eventData,
          id: Date.now().toString(),
          attendees: 1,
          isJoined: true,
          createdAt: new Date().toISOString(),
        };
        return mockEvent;
      }
      
      throw error;
    }
  }

  // Join an event
  async joinEvent(eventId) {
    try {
      const response = await this.apiRequest(`/community/events/${eventId}/join`, {
        method: 'POST'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to join event:', error);
      throw error;
    }
  }

  // Leave an event
  async leaveEvent(eventId) {
    try {
      const response = await this.apiRequest(`/community/events/${eventId}/leave`, {
        method: 'POST'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to leave event:', error);
      throw error;
    }
  }

  // Get events for the current user (attending/created/all)
  async getMyEvents(type = 'attending') {
    try {
      const response = await this.apiRequest(`/community/events/user/my-events?type=${encodeURIComponent(type)}`);
      return response.data || [];
    } catch (error) {
      console.error('Failed to fetch my events:', error);
      return [];
    }
  }

  // ===== GROUPS =====

  // Get all community groups
  async getGroups() {
    try {
      const response = await this.apiRequest('/community/groups');
      
      // Handle advancedDP backend response format
      if (response.success && response.data) {
        // Ensure each group has _id for React Native keys and validate data
        const groupsWithId = response.data
          .filter(group => group && group._id) // Filter out invalid items
          .map((group, index) => {
            // Ensure _id is a string and unique
            const groupId = group._id ? group._id.toString() : `fallback-${index}`;
            return {
              ...group,
              _id: groupId, // Ensure _id is a string
              id: groupId, // Keep id for backward compatibility
              // Ensure required fields have fallbacks
              name: group.name || 'Untitled Group',
              description: group.description || 'No description available',
              category: group.category || 'General',
              isPrivate: group.isPrivate || false,
              memberCount: group.memberCount || 0,
              maxMembers: group.maxMembers || '∞',
              isJoined: group.isJoined || false,
              image: group.image || null,
              creator: group.creator || { name: 'Unknown Creator' }
            };
          });
        
        console.log('✅ Processed groups with _id:', groupsWithId.length);
        console.log('🔍 First group _id:', groupsWithId[0]?._id);
        return groupsWithId;
      }
      
      // Fallback for other response formats
      return response.data || [];
    } catch (error) {
      console.error('Failed to fetch groups:', error);
      
      // Check if it's a 404 error (endpoint doesn't exist)
      if (error.name === 'NotFoundError' || error.message.includes('Not Found')) {
        console.log('🔄 Endpoint not found, falling back to sample groups data');
        return this.getSampleGroups();
      }
      
      // Check if it's a server error
      if (error.message.includes('Server error') || error.message.includes('Internal server error')) {
        console.log('🔄 Server error detected, falling back to sample groups data');
        return this.getSampleGroups();
      }
      
      // For other errors, return sample data
      console.log('🔄 Error occurred, falling back to sample groups data');
      return this.getSampleGroups();
    }
  }

  // Create a new group
  async createGroup(groupData) {
    try {
      const response = await this.apiRequest('/community/groups', {
        method: 'POST',
        body: JSON.stringify(groupData)
      });
      return response.data;
    } catch (error) {
      console.error('Failed to create group:', error);
      
      // If endpoint doesn't exist, create a mock group for development
      if (error.name === 'NotFoundError' || error.message.includes('Not Found')) {
        console.log('🔄 Endpoint not found, creating mock group for development');
        const mockGroup = {
          ...groupData,
          id: Date.now().toString(),
          members: 1,
          isJoined: true,
          createdAt: new Date().toISOString(),
          lastActivity: new Date().toISOString(),
        };
        return mockGroup;
      }
      
      throw error;
    }
  }

  // Join a group
  async joinGroup(groupId) {
    try {
      const response = await this.apiRequest(`/community/groups/${groupId}/join`, {
        method: 'POST'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to join group:', error);
      
      // If endpoint doesn't exist, return mock success for development
      if (error.name === 'NotFoundError' || error.message.includes('Not Found')) {
        console.log('🔄 Endpoint not found, mock joining group for development');
        return { success: true, message: 'Mock: Group joined successfully' };
      }
      
      throw error;
    }
  }

  // Leave a group
  async leaveGroup(groupId) {
    try {
      const response = await this.apiRequest(`/community/groups/${groupId}/leave`, {
        method: 'POST'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to leave group:', error);
      
      // If endpoint doesn't exist, return mock success for development
      if (error.name === 'NotFoundError' || error.message.includes('Not Found')) {
        console.log('🔄 Endpoint not found, mock leaving group for development');
        return { success: true, message: 'Mock: Group left successfully' };
      }
      
      throw error;
    }
  }

  // ===== SAMPLE DATA (Fallback) =====

  getSampleEvents() {
    return [
      {
        _id: '1',
        id: '1',
        title: 'Farmers Market Meetup',
        description: 'Support local farmers and discover fresh, organic produce',
        date: 'Feb 1, 2024',
        time: '9:00 AM - 12:00 PM',
        location: 'Downtown Market',
        attendees: 67,
        image: 'https://via.placeholder.com/300x200',
        category: 'Market',
        isJoined: false,
        maxAttendees: 200,
        organizer: {
          _id: 'sample-user',
          id: 'sample-user',
          name: 'Local Farmers Association'
        },
        createdAt: new Date().toISOString(),
      },
    ];
  }

  getSampleGroups() {
    return [];
  }

  // Update API URL when it changes
  updateApiUrl(newUrl) {
    this.baseURL = newUrl;
    console.log('CommunityService API URL updated to:', newUrl);
  }
}

export default CommunityService;
