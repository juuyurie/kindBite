import React from 'react';
import { TouchableOpacity, Text, StyleSheet, Alert, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Colors, AppConstants } from '../utils/constants';
import { requestCameraPermissions, handleCameraError } from '../utils/cameraHelper';

const CameraButton = ({ onImageCaptured, style, text = "Take Photo" }) => {
  const requestPermissions = async () => {
    return await requestCameraPermissions();
  };

  const takePhoto = async () => {
    // Check if we're in a web environment
    if (Platform.OS === 'web') {
      console.log('Camera not available on web - using file picker instead');
      pickImage();
      return;
    }

    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      console.log('Launching camera...');
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: false,
      });

      console.log('Camera result:', result);
      
      if (!result.canceled && result.assets && result.assets[0]) {
        console.log('Photo captured:', result.assets[0].uri);
        onImageCaptured(result.assets[0].uri);
      } else if (result.canceled) {
        console.log('Camera was canceled');
      } else {
        console.log('No photo captured');
      }
    } catch (error) {
      console.error('Camera error:', error);
      handleCameraError(error);
    }
  };

  const pickImage = async () => {
    // On web, we can always try to pick images
    if (Platform.OS !== 'web') {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;
    }

    try {
      console.log('Launching image library...');
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: false,
      });

      console.log('Library result:', result);
      
      if (!result.canceled && result.assets && result.assets[0]) {
        console.log('Image selected:', result.assets[0].uri);
        onImageCaptured(result.assets[0].uri);
      } else if (result.canceled) {
        console.log('Image selection was canceled');
      } else {
        console.log('No image selected');
      }
    } catch (error) {
      console.error('Image picker error:', error);
      handleCameraError(error);
    }
  };

  const showImageOptions = () => {
    if (Alert && Alert.alert) {
      Alert.alert(
        'Add Photo',
        'Choose how you want to add a photo',
        [
          { text: 'Take Photo', onPress: takePhoto },
          { text: 'Choose from Library', onPress: pickImage },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    } else {
      console.warn('Alert not available - defaulting to camera');
      takePhoto();
    }
  };

  return (
    <TouchableOpacity style={[styles.button, style]} onPress={showImageOptions}>
      <Text style={styles.buttonText}>{text}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: Colors.accent,
    minWidth: 120,
    minHeight: 50,
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  buttonPressed: {
    backgroundColor: Colors.highlight,
    transform: [{ scale: 0.95 }],
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  icon: {
    color: Colors.white,
    fontSize: 24,
  },
});

export default CameraButton;
