import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import { Colors, AppConstants } from '../utils/constants';
import { Ionicons } from '@expo/vector-icons';
import { locationService } from '../services/locationService';

const LocationScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const [location, setLocation] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [locationPermission, setLocationPermission] = useState(null);

  useEffect(() => {
    checkLocationPermission();
  }, []);

  const checkLocationPermission = async () => {
    const { status } = await Location.getForegroundPermissionsAsync();
    setLocationPermission(status);
  };

  const requestLocationPermission = async () => {
    setIsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status);
      
      if (status === 'granted') {
        await getCurrentLocation();
      } else {
        Alert.alert(
          'Location Permission Required',
          'We need your location to show you nearby food shares. You can still enter your location manually.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      Alert.alert('Error', 'Failed to get your location. Please try again or enter manually.');
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
        timeout: 10000, // 10 second timeout
      });

      // Reverse geocode to get city/suburb
      const reverseGeocode = await Location.reverseGeocodeAsync({
        latitude: currentLocation.coords.latitude,
        longitude: currentLocation.coords.longitude,
      });

      if (reverseGeocode && reverseGeocode.length > 0) {
        const address = reverseGeocode[0];
        const city = address.city || address.subregion || address.region || 'Unknown Location';
        setLocation(city);
        Alert.alert('Location Found!', `Your location: ${city}`, [
          { text: 'OK' }
        ]);
      } else {
        Alert.alert('Location Found', 'Location detected but could not determine city name. Please enter manually.');
      }
    } catch (error) {
      console.error('Error getting current location:', error);
      if (error.code === 'TIMEOUT') {
        Alert.alert('Timeout', 'Location request timed out. Please try again or enter manually.');
      } else {
        Alert.alert('Error', 'Failed to get your current location. Please try again or enter manually.');
      }
    }
  };

  const handleContinue = async () => {
    if (!location.trim()) {
      Alert.alert('Location Required', 'Please enter your location or use your current location.');
      return;
    }

    try {
      // Save location to storage
      const saved = await locationService.saveLocation(location);
      if (saved) {
        console.log('Location saved successfully:', location);
        // Navigate to the main app
        navigation.replace('Main');
      } else {
        Alert.alert('Error', 'Failed to save location. Please try again.');
      }
    } catch (error) {
      console.error('Error saving location:', error);
      Alert.alert('Error', 'Failed to save location. Please try again.');
    }
  };

  const isContinueDisabled = !location.trim();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: 90 }]}>
        <Text style={styles.title}>Welcome to KindBite!</Text>
        <Text style={styles.subtitle}>
          Let's set your location so you can see nearby food shares.
        </Text>
      </View>

      {/* Illustration */}
      <View style={styles.illustrationContainer}>
        <View style={styles.illustration}>
          <Ionicons name="location" size={80} color={Colors.primary} />
          <Ionicons name="restaurant" size={60} color={Colors.accent} style={styles.foodIcon} />
          <Ionicons name="heart" size={40} color={Colors.highlight} style={styles.heartIcon} />
        </View>
      </View>

      {/* Location Options */}
      <View style={styles.optionsContainer}>
        {/* Current Location Button */}
        <TouchableOpacity
          style={styles.currentLocationButton}
          onPress={requestLocationPermission}
          disabled={isLoading}
        >
          <Ionicons 
            name="location" 
            size={20} 
            color={Colors.white} 
            style={styles.buttonIcon}
          />
          <Text style={styles.currentLocationText}>
            {isLoading ? 'Getting Location...' : 'Use My Current Location'}
          </Text>
          {isLoading && <ActivityIndicator size="small" color={Colors.white} style={styles.loadingSpinner} />}
        </TouchableOpacity>

        {/* Manual Location Input */}
        <View style={styles.manualInputContainer}>
          <Text style={styles.inputLabel}>Or enter your location manually:</Text>
          <TextInput
            style={styles.locationInput}
            placeholder="Enter city, suburb, or postcode"
            value={location}
            onChangeText={setLocation}
            placeholderTextColor={Colors.textSecondary}
          />
        </View>
      </View>

      {/* Privacy Note */}
      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark" size={16} color={Colors.primary} />
        <Text style={styles.privacyText}>
          We only use your location to show food shares near you. Your exact location is never shared.
        </Text>
      </View>

      {/* Continue Button */}
      <TouchableOpacity
        style={[styles.continueButton, isContinueDisabled && styles.continueButtonDisabled]}
        onPress={handleContinue}
        disabled={isContinueDisabled}
      >
        <Text style={styles.continueButtonText}>Continue to Food Feed</Text>
        <Ionicons name="arrow-forward" size={20} color={Colors.white} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.pageBackground,
  },
  content: {
    flex: 1,
    padding: AppConstants.UI.PADDING_LARGE,
    justifyContent: 'space-between',
  },
  header: {
    alignItems: 'center',
    marginTop: AppConstants.UI.MARGIN_LARGE,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.primary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: AppConstants.UI.MARGIN,
  },
  illustrationContainer: {
    alignItems: 'center',
    marginVertical: AppConstants.UI.MARGIN_LARGE,
  },
  illustration: {
    width: 200,
    height: 200,
    backgroundColor: Colors.cardBackground,
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    position: 'relative',
  },
  foodIcon: {
    position: 'absolute',
    top: 30,
    right: 30,
  },
  heartIcon: {
    position: 'absolute',
    bottom: 30,
    left: 30,
  },
  optionsContainer: {
    marginVertical: AppConstants.UI.MARGIN_LARGE,
  },
  currentLocationButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: AppConstants.UI.PADDING,
    paddingHorizontal: AppConstants.UI.PADDING_LARGE,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginBottom: AppConstants.UI.MARGIN_LARGE,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonIcon: {
    marginRight: AppConstants.UI.MARGIN_SMALL,
  },
  currentLocationText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingSpinner: {
    marginLeft: AppConstants.UI.MARGIN_SMALL,
  },
  manualInputContainer: {
    marginBottom: AppConstants.UI.MARGIN_LARGE,
  },
  inputLabel: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  locationInput: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    paddingHorizontal: AppConstants.UI.PADDING,
    paddingVertical: AppConstants.UI.PADDING,
    fontSize: 16,
    color: Colors.primary,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.sectionBackground,
    padding: AppConstants.UI.PADDING,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginBottom: AppConstants.UI.MARGIN_LARGE,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  privacyText: {
    fontSize: 14,
    color: Colors.primary,
    lineHeight: 20,
    marginLeft: AppConstants.UI.MARGIN_SMALL,
    flex: 1,
  },
  continueButton: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: AppConstants.UI.PADDING,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginBottom: AppConstants.UI.MARGIN_LARGE,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  continueButtonDisabled: {
    backgroundColor: Colors.textSecondary,
    opacity: 0.6,
  },
  continueButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: AppConstants.UI.MARGIN_SMALL,
  },
});

export default LocationScreen;
