import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { serviceRegistry } from '../services/serviceRegistry';
import { Colors, AppConstants, FoodCategories } from '../utils/constants';
import CameraButton from '../components/CameraButton';
import * as FileSystem from 'expo-file-system';
import DateTimePickerModal from 'react-native-modal-datetime-picker';

const PostFoodScreen = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const capturedImage = route.params?.capturedImage;
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    location: '',
    pickupAddress: '',
    expiryDate: '',
    image: capturedImage || null,
  });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [hasImage, setHasImage] = useState(false);
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [expiryDateObj, setExpiryDateObj] = useState(null);

  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Wait for service registry to be ready
        if (!serviceRegistry.isReady()) {
          console.log('Service registry not ready, waiting...');
          // Wait a bit and try again
          setTimeout(() => {
            const user = serviceRegistry.getAuthService().getCurrentUser();
            setCurrentUser(user);
            console.log('User loaded after delay:', user);
          }, 1000);
          return;
        }
        
        const user = serviceRegistry.getAuthService().getCurrentUser();
        setCurrentUser(user);
        console.log('User loaded immediately:', user);
        
        // Get location from storage
        const getUserLocation = async () => {
          try {
            const { locationService } = await import('../services/locationService');
            const userLocation = await locationService.getLocation();
            if (userLocation) {
              setFormData(prev => ({
                ...prev,
                location: userLocation,
              }));
            }
          } catch (error) {
            console.log('Could not load user location:', error);
          }
        };
        
        getUserLocation();
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };
    
    loadUserData();
    
    // Check if we have an initial image
    if (capturedImage) {
      setHasImage(true);
    }
    // Initialize expiry date state from existing value
    if (formData.expiryDate) {
      const d = new Date(formData.expiryDate);
      if (!isNaN(d.getTime())) setExpiryDateObj(d);
    }
  }, [capturedImage]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      // Reload user, location, and keep current form values
      if (serviceRegistry.isReady()) {
        const user = serviceRegistry.getAuthService().getCurrentUser();
        setCurrentUser(user);
        try {
          const { locationService } = await import('../services/locationService');
          const userLocation = await locationService.getLocation();
          if (userLocation) {
            setFormData(prev => ({ ...prev, location: userLocation }));
          }
        } catch {}
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateForm = () => {
    console.log('=== VALIDATING FORM ===');
    console.log('Title:', formData.title, 'Length:', formData.title?.length);
    console.log('Description:', formData.description, 'Length:', formData.description?.length);
    console.log('Category:', formData.category);
    console.log('Location:', formData.location);
    console.log('Pickup Address:', formData.pickupAddress);
    console.log('Expiry Date:', formData.expiryDate);
    
    if (!formData.title || !formData.description || !formData.category || 
        !formData.location || !formData.pickupAddress || !formData.expiryDate) {
      console.log('Missing required fields');
      Alert.alert('Error', 'Please fill in all required fields');
      return false;
    }

    // Require an image (backend mandates it)
    if (!formData.image) {
      Alert.alert('Error', 'Please add a photo of your food.');
      return false;
    }

    // Disallow placeholder location string
    if (typeof formData.location === 'string' && formData.location.trim().toLowerCase().includes('no location set')) {
      Alert.alert('Error', 'Please set your location in your profile before posting.');
      return false;
    }

    if (formData.title.length < AppConstants.VALIDATION.MIN_TITLE_LENGTH) {
      Alert.alert('Error', `Title must be at least ${AppConstants.VALIDATION.MIN_TITLE_LENGTH} characters long`);
      return false;
    }

    if (formData.description.length < AppConstants.VALIDATION.MIN_DESCRIPTION_LENGTH) {
      Alert.alert('Error', `Description must be at least ${AppConstants.VALIDATION.MIN_DESCRIPTION_LENGTH} characters long`);
      return false;
    }

    const today = new Date();
    const expiryDate = new Date(formData.expiryDate);
    if (expiryDate <= today) {
      Alert.alert('Error', 'Expiry date must be in the future');
      return false;
    }

    return true;
  };

  const handlePostFood = async () => {
    console.log('=== POSTING FOOD ===');
    console.log('Form data:', formData);
    console.log('Current user:', currentUser);
    
    // Check if user is logged in
    if (!currentUser || !(currentUser.id || currentUser._id)) {
      console.log('No user logged in');
      Alert.alert('Error', 'Please log in to post food');
      return;
    }
    
    if (!validateForm()) {
      console.log('Form validation failed');
      return;
    }

    setLoading(true);
    try {
      // Handle image data - now image should already be base64 if it was local
      let imageUrl = formData.image;
      let imageData = formData.image;
      
      // If image is base64, use it directly; if it's still a local path, convert it
      if (imageData && imageData.startsWith('data:image/')) {
        console.log('Base64 image detected, using directly');
        imageUrl = 'https://via.placeholder.com/300x200?text=Food+Photo'; // For backend validation
      } else if (imageData && (imageData.startsWith('file://') || imageData.startsWith('/var/') || imageData.startsWith('/private/'))) {
        console.log('Local image detected, converting to base64...');
        imageData = await convertImageToBase64(imageData);
        imageUrl = 'https://via.placeholder.com/300x200?text=Food+Photo'; // For backend validation
      }

      // Ensure expiry date is in ISO format
      let expiryDate = formData.expiryDate;
      if (expiryDate) {
        const date = new Date(expiryDate);
        if (isNaN(date.getTime())) {
          throw new Error('Invalid expiry date format');
        }
        // Send full ISO string to satisfy stricter backends
        expiryDate = date.toISOString();
      }

      // Map categories to safer backend values (best-effort)
      const normalizeCategory = (cat) => {
        if (!cat) return 'Other';
        const c = String(cat).trim().toLowerCase();
        // Map to the backend's exact enum values (Title Case)
        const map = {
          'canned goods': 'Canned Goods',
          'frozen foods': 'Frozen Foods',
          'baked goods': 'Baked Goods',
          'desserts': 'Desserts',
          'grains': 'Grains',
          'dairy': 'Dairy',
          'produce': 'Produce',
          'meals': 'Meals',
          'snacks': 'Snacks',
          'beverages': 'Beverages',
          'other': 'Other',
        };
        return map[c] || 'Other';
      };
      const categoryForBackend = normalizeCategory(formData.category);

      const foodData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        category: categoryForBackend,
        location: formData.location.trim(),
        pickupAddress: formData.pickupAddress.trim(),
        image: imageData, // Base64 if available
        imageUrl: imageUrl || undefined, // Provide URL for backends that require it
        expiryDate: expiryDate,
      };

      console.log('Food data to send:', foodData);
      console.log('Calling foodService.createFood...');
      
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
        setLoading(false);
        return;
      }
      
      // Validate data format before sending
      if (!foodData.title || !foodData.description || !foodData.category || 
          !foodData.location || !foodData.pickupAddress || !foodData.expiryDate) {
        throw new Error('Missing required fields');
      }
      
      const tryPost = async () => {
        try {
          return await serviceRegistry.getFoodService().createFood(foodData);
        } catch (e) {
          const msg = String(e?.message || '').toLowerCase();
          if (msg.includes('invalid category')) {
            const fallback = { ...foodData, category: 'Other' };
            console.warn('Retrying post with fallback category=Other');
            return await serviceRegistry.getFoodService().createFood(fallback);
          }
          throw e;
        }
      };

      const result = await tryPost();
      console.log('Food posted successfully:', result);
      
      Alert.alert('Success', 'Food posted successfully!', [
        { text: 'OK', onPress: () => navigation.navigate('Home') }
      ]);
    } catch (error) {
      console.error('Error posting food:', error);
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectCategory = (category) => {
    setFormData(prev => ({ ...prev, category }));
  };

  const convertImageToBase64 = async (imageUri) => {
    try {
      if (imageUri && (imageUri.startsWith('file://') || imageUri.startsWith('/var/') || imageUri.startsWith('/private/'))) {
        console.log('Converting local image to base64...');
        const base64 = await FileSystem.readAsStringAsync(imageUri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        return `data:image/jpeg;base64,${base64}`;
      }
      return imageUri;
    } catch (error) {
      console.error('Error converting image to base64:', error);
      return imageUri; // Fallback to original URI
    }
  };

  const handleImageCaptured = async (imageUri) => {
    console.log('Image captured:', imageUri);
    
    if (imageUri) {
      // Convert local image to base64 for proper display
      const processedImage = await convertImageToBase64(imageUri);
      setFormData(prev => ({ 
        ...prev, 
        image: processedImage 
      }));
      setHasImage(true);
      console.log('Image processed and set successfully:', processedImage);
    } else {
      console.log('No image captured');
    }
  };

  return (
    <View style={styles.container}>
      <KeyboardAvoidingView 
        style={[styles.container, { paddingTop: 0 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          contentContainerStyle={[styles.scrollContainer, { paddingBottom: 140 }]}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
          }
        >
          <View style={styles.header}>
            <Text style={styles.title}>Share Your Food</Text>
            <Text style={styles.subtitle}>
              Help reduce food waste by sharing with your community
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.imageContainer}>
              {!hasImage ? (
                <View style={styles.noImageContainer}>
                  <CameraButton 
                    onImageCaptured={handleImageCaptured}
                    text="Add Photo"
                    style={styles.imageButton}
                  />
                </View>
              ) : (
                <>
                  <Image source={{ uri: formData.image }} style={styles.foodImage} />
                  <CameraButton 
                    onImageCaptured={handleImageCaptured}
                    text="Change Photo"
                    style={styles.changeImageButton}
                  />
                </>
              )}
            </View>

            <TextInput
              style={styles.input}
              placeholder="Food Title (e.g., Homemade Pizza)"
              value={formData.title}
              onChangeText={(value) => handleInputChange('title', value)}
              autoCapitalize="words"
            />

            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe your food item. Include ingredients, preparation method, and any special notes..."
              value={formData.description}
              onChangeText={(value) => handleInputChange('description', value)}
              multiline
              numberOfLines={4}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.categoryContainer}>
              {FoodCategories.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryButton,
                    formData.category === category && styles.categoryButtonSelected,
                  ]}
                  onPress={() => handleSelectCategory(category)}
                >
                  <Text
                    style={[
                      styles.categoryButtonText,
                      formData.category === category && styles.categoryButtonTextSelected,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              style={[styles.input, styles.locationInput]}
              placeholder="Location set from your profile"
              value={formData.location || 'No location set'}
              onChangeText={(value) => handleInputChange('location', value)}
              autoCapitalize="words"
              editable={false}
            />

            <TextInput
              style={styles.input}
              placeholder="Pickup Address (e.g., 123 Main St, Downtown)"
              value={formData.pickupAddress}
              onChangeText={(value) => handleInputChange('pickupAddress', value)}
              autoCapitalize="words"
            />

            <Text style={styles.label}>Expiry Date</Text>
            <TouchableOpacity
              style={styles.input}
              onPress={() => setShowExpiryPicker(true)}
            >
              <Text style={styles.inputValueText}>
                {expiryDateObj
                  ? expiryDateObj.toLocaleDateString()
                  : 'Select expiry date'}
              </Text>
            </TouchableOpacity>

            <DateTimePickerModal
              isVisible={showExpiryPicker}
              mode="date"
              display="spinner"
              minimumDate={new Date()}
              date={expiryDateObj || new Date(Date.now() + 24*60*60*1000)}
              themeVariant="light"
              isDarkModeEnabled={false}
              textColor={Colors.text}
              onConfirm={(date) => {
                setShowExpiryPicker(false);
                setExpiryDateObj(date);
                handleInputChange('expiryDate', date.toISOString());
              }}
              onCancel={() => setShowExpiryPicker(false)}
            />

            <TouchableOpacity
              style={[styles.postButton, loading && styles.buttonDisabled]}
              onPress={handlePostFood}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size={20} color={Colors.white} />
              ) : (
                <Text style={styles.postButtonText}>Post Food</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.postButton, { backgroundColor: Colors.accent, marginTop: AppConstants.UI.MARGIN_SMALL }]}
              onPress={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <ActivityIndicator size={20} color={Colors.white} />
              ) : (
                <Text style={styles.postButtonText}>Refresh</Text>
              )}
            </TouchableOpacity>
            
            
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.pageBackground,
  },
  scrollContainer: {
    padding: AppConstants.UI.PADDING,
  },
  header: {
    alignItems: 'center',
    marginBottom: AppConstants.UI.MARGIN_LARGE,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: AppConstants.UI.PADDING_SMALL,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  form: {
    width: '100%',
  },
  imageContainer: {
    alignItems: 'center',
    marginBottom: AppConstants.UI.MARGIN_LARGE,
  },
  foodImage: {
    width: '100%',
    height: 200,
    borderRadius: AppConstants.UI.BORDER_RADIUS_LARGE,
    marginBottom: AppConstants.UI.PADDING_SMALL,
  },
  imageButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: AppConstants.UI.PADDING_LARGE,
    paddingVertical: AppConstants.UI.PADDING_LARGE,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    minHeight: 60,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  imageButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    marginBottom: AppConstants.UI.MARGIN,
    fontSize: 16,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  inputValueText: {
    fontSize: 16,
    color: Colors.text,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: AppConstants.UI.MARGIN,
  },
  categoryButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: AppConstants.UI.BORDER_RADIUS_LARGE,
    paddingHorizontal: AppConstants.UI.PADDING,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    backgroundColor: Colors.white,
    marginRight: AppConstants.UI.MARGIN_SMALL,
    marginBottom: AppConstants.UI.MARGIN_SMALL,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  categoryButtonSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryButtonText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  categoryButtonTextSelected: {
    color: Colors.white,
    fontWeight: 'bold',
  },
  postButton: {
    backgroundColor: Colors.primary,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    alignItems: 'center',
    marginTop: AppConstants.UI.MARGIN_LARGE,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  postButtonText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  noImageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: AppConstants.UI.PADDING_LARGE,
  },
  changeImageButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: AppConstants.UI.PADDING_LARGE,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginTop: AppConstants.UI.MARGIN_SMALL,
  },
  locationInput: {
    backgroundColor: Colors.lightGray,
    borderColor: Colors.border,
    borderWidth: 1,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    marginBottom: AppConstants.UI.MARGIN,
    fontSize: 16,
    color: Colors.textSecondary,
    fontStyle: 'italic',
  },
});

export default PostFoodScreen; 