import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  ScrollView,
  RefreshControl,
  TextInput,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { serviceRegistry } from '../services/serviceRegistry';
import FoodCard from '../components/FoodCard';
import { useFocusEffect } from '@react-navigation/native';

import { Colors, AppConstants } from '../utils/constants';

const ProfileScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const [currentUser, setCurrentUser] = useState(null);
  const [userFoods, setUserFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('posts'); // 'posts', 'volunteering', or 'settings'
  
  // New state for profile editing
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    location: '',
  });
  const [showImagePicker, setShowImagePicker] = useState(false);
  const [joinedEvents, setJoinedEvents] = useState([]);

  const loadJoinedEvents = useCallback(async () => {
    try {
      if (!serviceRegistry.isReady()) {
        return;
      }
      const communityService = serviceRegistry.getCommunityService();
      const attending = await communityService.getMyEvents('attending');
      const mapped = (attending || []).filter(ev => ev && ev._id).map(ev => ({
        _id: ev._id,
        title: ev.title,
        formattedDate: ev.formattedDate || (ev.date ? new Date(ev.date).toLocaleDateString() : ''),
        time: ev.time || '10:00 AM',
        location: ev.location || 'Community Center',
      }));
      setJoinedEvents(mapped);
    } catch (e) {
      console.warn('⚠️ Failed to load joined events from backend:', e?.message || e);
      setJoinedEvents([]);
    }
  }, []);

  useEffect(() => {
    loadUserData();
    loadJoinedEvents();
  }, [loadJoinedEvents]);

  useFocusEffect(
    useCallback(() => {
      // Refresh joined events whenever this screen gains focus
      loadJoinedEvents();
    }, [loadJoinedEvents])
  );

  const loadUserData = useCallback(async () => {
    try {
      console.log('🔍 ProfileScreen: loadUserData called');
      
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        console.log('Service registry not ready yet, skipping user data load');
        return;
      }

      console.log('🔍 ProfileScreen: Service registry is ready');
      const user = serviceRegistry.getAuthService().getCurrentUser();
      console.log('🔍 ProfileScreen: Retrieved user from auth service:', user);
      console.log('🔍 ProfileScreen: User ID:', user?._id || user?.id);
      
      setCurrentUser(user);

      if (user) {
        const userId = user._id || user.id;
        console.log('🔍 ProfileScreen: Using user ID for API calls:', userId);
        
        // Load user foods in background to avoid blocking UI
        setTimeout(async () => {
          try {
            const foods = await serviceRegistry.getFoodService().getFoodsByUser(userId);
            // Filter out any invalid items and ensure _id exists
            const validFoods = foods.filter(food => food && food._id);
            setUserFoods(validFoods);
          } catch (foodsError) {
            console.warn('⚠️ Failed to load user foods:', foodsError?.message || foodsError);
            setUserFoods([]);
            // Non-blocking notice; user can still see profile
            Alert.alert('Note', 'Could not load your posts right now. You can still use your profile.');
          }
        }, 100);
        
        // Initialize edit form with current user data
        setEditForm({
          name: user.name || '',
          email: user.email || '',
          location: user.location || '',
        });
        
        console.log('✅ ProfileScreen: User data loaded successfully');
      } else {
        console.warn('⚠️ ProfileScreen: No user data available');
      }
    } catch (error) {
      console.error('❌ ProfileScreen: Error loading user data:', error);
      const message = String(error?.message || '');
      if (message.includes('Not authorized') || message.includes('401')) {
        try {
          if (serviceRegistry.isReady()) {
            await serviceRegistry.getAuthService().logout();
          }
        } catch {}
        Alert.alert('Session expired', 'Please log in again.');
        navigation.replace('Login');
        return;
      }
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  };

  // New profile editing functions
  const startEditingProfile = () => {
    setIsEditingProfile(true);
  };

  const cancelEditingProfile = () => {
    setEditForm({
      name: currentUser.name || '',
      email: currentUser.email || '',
      location: currentUser.location || '',
    });
    setIsEditingProfile(false);
  };

  const saveProfileChanges = async () => {
    try {
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
        return;
      }

      const updates = {};
      let hasChanges = false;

      // Only include fields that have actually changed
      Object.keys(editForm).forEach(key => {
        if (editForm[key] !== currentUser[key]) {
          updates[key] = editForm[key];
          hasChanges = true;
        }
      });

      if (!hasChanges) {
        setIsEditingProfile(false);
        return;
      }

      const updatedUser = await serviceRegistry.getAuthService().updateProfile(updates);
      setCurrentUser(updatedUser);
      setIsEditingProfile(false);
      
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (error) {
      Alert.alert('Error', `Failed to update profile: ${error.message}`);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const base64 = result.assets[0].base64;
        const mime = result.assets[0].mimeType || 'image/jpeg';
        const dataUrl = `data:${mime};base64,${base64}`;
        await uploadProfileImage(dataUrl);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required to take a photo');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const base64 = result.assets[0].base64;
        const mime = result.assets[0].mimeType || 'image/jpeg';
        const dataUrl = `data:${mime};base64,${base64}`;
        await uploadProfileImage(dataUrl);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const uploadProfileImage = async (imageDataUrl) => {
    setIsUploadingImage(true);
    try {
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
        setIsUploadingImage(false);
        return;
      }

      const updatedUser = await serviceRegistry.getAuthService().uploadProfilePicture(imageDataUrl);
      
      setCurrentUser(updatedUser);
      Alert.alert('Success', 'Profile picture updated!');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update profile picture');
    } finally {
      setIsUploadingImage(false);
    }
  };





  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // Check if service registry is ready before accessing services
              if (!serviceRegistry.isReady()) {
                Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
                return;
              }

              await serviceRegistry.getAuthService().logout();
              navigation.replace('Login');
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const handleDeleteFood = (foodId) => {
    Alert.alert(
      'Delete Food',
      'Are you sure you want to delete this food listing?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              // Check if service registry is ready before accessing services
              if (!serviceRegistry.isReady()) {
                Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
                return;
              }

              await serviceRegistry.getFoodService().deleteFood(foodId);
              Alert.alert('Success', 'Food listing deleted.');
              loadUserData(); // Refresh data
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const renderFoodItem = useCallback(({ item }) => (
    <View style={styles.foodItem}>
      <FoodCard food={item} onPress={() => navigation.navigate('FoodDetail', { food: item })} />
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleDeleteFood(item._id)}
      >
        <Text style={styles.deleteButtonText}>Delete</Text>
      </TouchableOpacity>
    </View>
  ), [navigation, handleDeleteFood]);

  const memoizedUserFoods = useMemo(() => {
    if (!userFoods.length) return null;
    
    return userFoods.map((item, index) => {
      if (!item || !item._id) {
        console.warn('Skipping invalid food item:', item);
        return null;
      }
      return (
        <View key={`food-${item._id}-${index}`}>
          {renderFoodItem({ item, index })}
        </View>
      );
    });
  }, [userFoods, renderFoodItem]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (!currentUser) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Please log in to view your profile.</Text>
        <TouchableOpacity
          style={styles.loginButton}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.loginButtonText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Back Button */}
      <View style={styles.backButtonContainer}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.primary} />
          <Text style={styles.backButtonText}>Back</Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView
        style={[styles.container, { paddingTop: 0, marginTop: -10 }]}
        contentContainerStyle={{ paddingBottom: 140 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.avatarContainer}
            onPress={() => setShowImagePicker(true)}
            disabled={isUploadingImage}
          >
            {currentUser.avatar ? (
              <Image
                source={{ uri: currentUser.avatar }}
                style={styles.avatar}
                defaultSource={require('../../assets/icon.png')}
                onError={(error) => {
                  console.log('❌ ProfileScreen: Avatar image failed to load:', error.nativeEvent);
                  // Set avatar to null so fallback shows
                  setCurrentUser({ ...currentUser, avatar: null });
                }}
                onLoad={() => console.log('✅ ProfileScreen: Avatar image loaded successfully')}
              />
            ) : (
              <View style={styles.fallbackAvatar}>
                <Text style={styles.fallbackAvatarText}>
                  {currentUser.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                </Text>
              </View>
            )}
            {isUploadingImage && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator color={Colors.white} size="small" />
              </View>
            )}
            <View style={styles.editAvatarButton}>
              <Ionicons name="camera" size={20} color={Colors.white} />
            </View>
          </TouchableOpacity>
          
          <View style={styles.userInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.userName}>{currentUser.name}</Text>
              <TouchableOpacity 
                style={styles.editButton}
                onPress={startEditingProfile}
              >
                <Ionicons name="create-outline" size={20} color={Colors.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.userEmail}>{currentUser.email}</Text>
            <Text style={styles.userLocation}>{currentUser.location}</Text>

          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>
              {userFoods.length}
            </Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          

        </View>



        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'posts' && styles.activeTabButton]}
            onPress={() => setActiveTab('posts')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'posts' && styles.activeTabButtonText]}>
              My Posts
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'volunteering' && styles.activeTabButton]}
            onPress={() => setActiveTab('volunteering')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'volunteering' && styles.activeTabButtonText]}>
              Volunteering
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'settings' && styles.activeTabButton]}
            onPress={() => setActiveTab('settings')}
          >
            <Text style={[styles.tabButtonText, activeTab === 'settings' && styles.activeTabButtonText]}>
              Settings
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'posts' && (
          <View style={styles.contentContainer}>
            {userFoods.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyTitle}>No Food Posts Yet</Text>
                <Text style={styles.emptyText}>
                  Start sharing food with your community by posting your first food item.
                </Text>
                <TouchableOpacity
                  style={styles.postButton}
                  onPress={() => navigation.navigate('Post')}
                >
                  <Text style={styles.postButtonText}>Post Food</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView scrollEnabled={false}>
                {memoizedUserFoods}
              </ScrollView>
            )}
          </View>
        )}

        {activeTab === 'volunteering' && (
          <View style={styles.contentContainer}>
            <View style={styles.volunteeringSection}>
              <Text style={styles.sectionTitle}>My Volunteering</Text>
              <Text style={styles.sectionSubtitle}>Events & Deliveries</Text>
              {joinedEvents.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Text style={styles.emptyTitle}>No events joined yet</Text>
                  <Text style={styles.emptyText}>Join events from the Community tab to see them here.</Text>
                </View>
              ) : (
                joinedEvents.map(ev => (
                  <View key={ev._id} style={styles.volunteeringCard}>
                    <View style={styles.volunteeringHeader}>
                      <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
                      <Text style={styles.volunteeringTitle}>{ev.title}</Text>
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusText}>Joined</Text>
                      </View>
                    </View>
                    <Text style={styles.volunteeringDescription}>{ev.formattedDate}</Text>
                    <View style={styles.volunteeringDetails}>
                      <Text style={styles.volunteeringDate}>{ev.time}</Text>
                      <Text style={styles.volunteeringLocation}>{ev.location}</Text>
                    </View>
                  </View>
                ))
              )}
              
            </View>
          </View>
        )}

        {activeTab === 'settings' && (
          <View style={styles.contentContainer}>
            <View style={styles.settingsSection}>
              <Text style={styles.sectionTitle}>Profile Settings</Text>
              <Text style={styles.sectionSubtitle}>Manage your account and preferences</Text>
              
              <TouchableOpacity
                style={styles.settingsCard}
                onPress={startEditingProfile}
              >
                <View style={styles.settingsCardHeader}>
                  <Ionicons name="person-outline" size={24} color={Colors.primary} />
                  <Text style={styles.settingsCardTitle}>Edit Profile Information</Text>
                  <Ionicons name="chevron-forward" size={24} color={Colors.textSecondary} />
                </View>
                <Text style={styles.settingsCardDescription}>
                  Update your name, email, and location
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.settingsCard}
                onPress={() => setShowImagePicker(true)}
              >
                <View style={styles.settingsCardHeader}>
                  <Ionicons name="camera-outline" size={24} color={Colors.primary} />
                  <Text style={styles.settingsCardTitle}>Change Profile Picture</Text>
                  <Ionicons name="chevron-forward" size={24} color={Colors.textSecondary} />
                </View>
                <Text style={styles.settingsCardDescription}>
                  Take a new photo or choose from your photo library
                </Text>
              </TouchableOpacity>
              

              

              

              
              
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Profile Editing Modal */}
      <Modal
        visible={isEditingProfile}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={cancelEditingProfile}>
                <Text style={styles.cancelButton}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={saveProfileChanges}>
                <Text style={styles.saveButton}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
          
          <ScrollView style={styles.modalContent}>
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Name</Text>
              <TextInput
                style={styles.formInput}
                value={editForm.name}
                onChangeText={(text) => setEditForm({...editForm, name: text})}
                placeholder="Enter your name"
                placeholderTextColor={Colors.textSecondary}
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Email</Text>
              <TextInput
                style={styles.formInput}
                value={editForm.email}
                onChangeText={(text) => setEditForm({...editForm, email: text})}
                placeholder="Enter your email"
                placeholderTextColor={Colors.textSecondary}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
            
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Location</Text>
              <TextInput
                style={styles.formInput}
                value={editForm.location}
                onChangeText={(text) => setEditForm({...editForm, location: text})}
                placeholder="Enter your location"
                placeholderTextColor={Colors.textSecondary}
              />
            </View>
            

          </ScrollView>
        </View>
      </Modal>

      {/* Image Picker Modal */}
      <Modal
        visible={showImagePicker}
        animationType="slide"
        transparent={true}
      >
        <View style={styles.imagePickerOverlay}>
          <View style={styles.imagePickerContainer}>
            <Text style={styles.imagePickerTitle}>Update Profile Picture</Text>
            
            <TouchableOpacity style={styles.imagePickerOption} onPress={takePhoto}>
              <Ionicons name="camera" size={28} color={Colors.primary} />
              <Text style={styles.imagePickerOptionText}>Take Photo</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.imagePickerOption} onPress={pickImage}>
              <Ionicons name="images" size={28} color={Colors.primary} />
              <Text style={styles.imagePickerOptionText}>Choose from Library</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.imagePickerCancel}
              onPress={() => setShowImagePicker(false)}
            >
              <Text style={styles.imagePickerCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>


    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.pageBackground, // Matches navbar background
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.pageBackground,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    backgroundColor: Colors.pageBackground,
  },
  errorText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  loginButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  loginButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  header: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  userLocation: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 4,
  },



  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTabButton: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  tabButtonText: {
    fontSize: 16,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  activeTabButtonText: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  contentContainer: {
    padding: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: Colors.cardBackground,
    marginHorizontal: 16,
    marginVertical: 16,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  postButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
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
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: Colors.error,
    margin: 16,
    padding: 16,
    borderRadius: 8,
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
  logoutButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  foodItem: {
    marginBottom: 16,
  },
  deleteButton: {
    backgroundColor: Colors.error,
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  deleteButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  requestItem: {
    backgroundColor: Colors.cardBackground,
    padding: 16,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  requestFoodTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
  },
  requestStatus: {
    fontSize: 12,
    color: Colors.warning,
    fontWeight: 'bold',
  },
  requestDetails: {
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: 12,
  },
  requestMessage: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 8,
    lineHeight: 20,
  },
  requestTime: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  requestActions: {
    flexDirection: 'row',
    gap: 12,
  },
  acceptButton: {
    backgroundColor: Colors.success,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
    marginRight: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  acceptButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  rejectButton: {
    backgroundColor: Colors.error,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    flex: 1,
    alignItems: 'center',
    marginLeft: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  rejectButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Volunteering styles
  volunteeringSection: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    marginBottom: 20,
  },
  volunteeringCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  volunteeringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  volunteeringTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
  },
  statusBadge: {
    backgroundColor: Colors.success,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  volunteeringDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  volunteeringDetails: {
    gap: 4,
  },
  volunteeringDate: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '500',
  },
  volunteeringLocation: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  findOpportunitiesButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  findOpportunitiesButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },

  // Settings styles
  settingsSection: {
    padding: 16,
  },
  settingsCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 80,
  },
  settingsCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  settingsCardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    flex: 1,
    marginLeft: 16,
  },
  settingsCardDescription: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginLeft: 48,
  },

  // Back button styles
  backButtonContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: Colors.lightGray,
    alignSelf: 'flex-start',
  },
  backButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },

  // Enhanced profile styles
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  editButton: {
    marginLeft: 8,
    padding: 4,
  },

  fallbackAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.primary,
    marginRight: 16,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  fallbackAvatarText: {
    fontSize: 36,
    color: Colors.white,
    fontWeight: 'bold',
  },

  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.pageBackground,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
  },
  cancelButton: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: Colors.lightGray,
  },
  saveButton: {
    fontSize: 13,
    color: Colors.white,
    fontWeight: '600',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: Colors.text,
    backgroundColor: Colors.white,
    minHeight: 48,
  },

  // Image picker styles
  imagePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  imagePickerContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 40,
  },
  imagePickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  imagePickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    minHeight: 60,
  },
  imagePickerOptionText: {
    fontSize: 18,
    color: Colors.text,
    marginLeft: 16,
    fontWeight: '600',
  },
  imagePickerCancel: {
    paddingVertical: 20,
    alignItems: 'center',
    marginTop: 12,
    minHeight: 60,
  },
  imagePickerCancelText: {
    fontSize: 18,
    color: Colors.error,
    fontWeight: '600',
  },

  // Test Image styles
  testImageContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 16,
    padding: 16,
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  testImageTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 12,
  },
  testImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
});

export default ProfileScreen; 