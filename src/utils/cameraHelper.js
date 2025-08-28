import * as ImagePicker from 'expo-image-picker';
import { Alert, Linking, Platform } from 'react-native';

export const checkCameraPermissions = async () => {
  try {
    const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
    const libraryStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
    
    return {
      camera: cameraStatus.status === 'granted',
      library: libraryStatus.status === 'granted',
      cameraStatus,
      libraryStatus
    };
  } catch (error) {
    console.error('Error checking permissions:', error);
    return { camera: false, library: false };
  }
};

export const requestCameraPermissions = async () => {
  try {
    // Check if we're in a web environment
    if (Platform.OS === 'web') {
      console.log('Running on web - camera permissions not available');
      return false;
    }

    const cameraStatus = await ImagePicker.requestCameraPermissionsAsync();
    const libraryStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus.status !== 'granted' || libraryStatus.status !== 'granted') {
      if (Alert && Alert.alert) {
        Alert.alert(
          'Permissions Required',
          'Camera and photo library access is needed to take and select photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => {
                if (Linking && Linking.openSettings) {
                  Linking.openSettings();
                }
              }
            }
          ]
        );
      } else {
        console.warn('Alert not available - permission denied');
      }
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error requesting permissions:', error);
    if (Alert && Alert.alert) {
      Alert.alert('Error', 'Failed to request camera permissions');
    } else {
      console.warn('Alert not available - permission error:', error.message);
    }
    return false;
  }
};

export const handleCameraError = (error) => {
  console.error('Camera error:', error);
  
  let message = 'Failed to access camera';
  
  if (error.message && error.message.includes('permission')) {
    message = 'Camera permission denied. Please enable camera access in Settings.';
  } else if (error.message && error.message.includes('unavailable')) {
    message = 'Camera is not available on this device.';
  } else if (error.message && error.message.includes('network')) {
    message = 'Network error. Please check your connection.';
  }
  
  if (Alert && Alert.alert) {
    Alert.alert('Camera Error', message, [
      { text: 'OK' },
      { 
        text: 'Settings', 
        onPress: () => {
          if (Linking && Linking.openSettings) {
            Linking.openSettings();
          }
        }
      }
    ]);
  } else {
    console.warn('Alert not available - camera error:', message);
  }
};
