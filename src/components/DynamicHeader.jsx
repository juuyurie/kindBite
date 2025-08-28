import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { serviceRegistry } from '../services/serviceRegistry';
import { locationService } from '../services/locationService';
import { Colors } from '../utils/constants';

const DynamicHeader = ({ routeName }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [userLocation, setUserLocation] = useState('');

  useEffect(() => {
    // Check if service registry is ready before accessing services
    if (!serviceRegistry.isReady()) {
      console.log('Service registry not ready yet, skipping user data load');
      return;
    }

    try {
      const user = serviceRegistry.getAuthService().getCurrentUser();
      setCurrentUser(user);
      loadUserLocation();
    } catch (error) {
      console.log('Could not load user data:', error);
    }
  }, []);

  // Reload location when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      // Check if service registry is ready before accessing services
      if (serviceRegistry.isReady()) {
        loadUserLocation();
      }
    }, [])
  );

  const loadUserLocation = async () => {
    // Check if service registry is ready before accessing services
    if (!serviceRegistry.isReady()) {
      console.log('Service registry not ready yet, skipping location load');
      return;
    }

    try {
      const location = await locationService.getLocation();
      if (location && location.trim() !== '') {
        setUserLocation(location);
      } else {
        setUserLocation('');
      }
    } catch (error) {
      console.log('Could not load user location:', error);
      setUserLocation('');
    }
  };

  const getHeaderTitle = () => {
    switch (routeName) {
      case 'Home':
        const firstName = currentUser?.firstName || 'there';
        const locationText = userLocation ? `📍 ${userLocation}` : '📍';
        return `Hello, ${firstName}! ${locationText}`;
      case 'Post':
        return 'Post Food';
      case 'Messages':
        return 'Messages';
      case 'Community':
        return 'Community';
      default:
        return 'Screen';
    }
  };

  return (
    <View style={styles.header}>
      <Text style={styles.headerTitle}>
        {getHeaderTitle()}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#D5EDE0', // Solid light mint green color
    height: 90,
    paddingTop: 45,
    paddingBottom: 15,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 0,
    zIndex: 99999,
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  headerTitle: {
    color: Colors.darkGray, // Dark gray from your color palette
    fontSize: 16, // Smaller font size
    fontWeight: 'bold',
    textAlign: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
});

export default DynamicHeader;
