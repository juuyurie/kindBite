import AsyncStorage from '@react-native-async-storage/async-storage';

const LOCATION_STORAGE_KEY = 'user_location';

export const locationService = {
  // Save user location
  saveLocation: async (location) => {
    try {
      await AsyncStorage.setItem(LOCATION_STORAGE_KEY, location);
      console.log('Location saved:', location);
      return true;
    } catch (error) {
      console.error('Error saving location:', error);
      return false;
    }
  },

  // Get user location
  getLocation: async () => {
    try {
      const location = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
      return location;
    } catch (error) {
      console.error('Error getting location:', error);
      return null;
    }
  },

  // Clear user location
  clearLocation: async () => {
    try {
      await AsyncStorage.removeItem(LOCATION_STORAGE_KEY);
      console.log('Location cleared');
      return true;
    } catch (error) {
      console.error('Error clearing location:', error);
      return false;
    }
  },

  // Check if user has set location
  hasLocation: async () => {
    try {
      const location = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
      return location !== null && location.trim() !== '';
    } catch (error) {
      console.error('Error checking location:', error);
      return false;
    }
  },
};

export default locationService;
