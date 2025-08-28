import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { serviceRegistry } from '../services/serviceRegistry';
import { messagingService } from '../services/messagingService';
import { Colors } from '../utils/constants';

const FoodDetailScreen = ({ route, navigation }) => {
  const { food } = route.params;
  const [currentUser, setCurrentUser] = useState(null);


  useEffect(() => {
    // Check if service registry is ready before accessing services
    if (!serviceRegistry.isReady()) {
      console.log('Service registry not ready yet, skipping user data load');
      return;
    }

    try {
      const user = serviceRegistry.getAuthService().getCurrentUser();
      setCurrentUser(user);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, []);

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const posted = new Date(timestamp);
    const diffInHours = Math.floor((now - posted) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours === 1) return '1 hour ago';
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '1 day ago';
    return `${diffInDays} days ago`;
  };



  const handleMessageUser = async () => {
    if (!currentUser) {
      Alert.alert('Error', 'Please log in to message users');
      return;
    }

    try {
      // Normalize IDs robustly
      const foodId = food?._id || food?.id;
      const candidatePosterObj = food?.postedBy && typeof food.postedBy === 'object' ? food.postedBy : null;
      const posterId = (
        candidatePosterObj?._id ||
        candidatePosterObj?.id ||
        food?.postedBy ||
        food?.postedById ||
        food?.ownerId ||
        food?.userId ||
        null
      );
      const currentUserId = (currentUser?._id || currentUser?.id);

      console.log('🔍 Debug - Food ID:', foodId);
      console.log('🔍 Debug - Poster ID:', posterId);
      console.log('🔍 Debug - Current User ID:', currentUserId);
      console.log('🔍 Debug - Food object:', JSON.stringify(food, null, 2));

      if (!foodId) throw new Error('Missing food identifier.');
      if (!posterId) throw new Error('Missing poster identifier.');
      if (!currentUserId) throw new Error('Missing current user identifier.');

      console.log('🔍 Debug - Calling getOrCreateConversation with:', { foodId, userId1: currentUserId, userId2: posterId });

      const conversation = await messagingService.getOrCreateConversation(
        foodId,
        currentUserId,
        posterId
      );

      console.log('🔍 Debug - Conversation response:', JSON.stringify(conversation, null, 2));

      if (!conversation) {
        throw new Error('No conversation data received from server.');
      }

      const convoId = conversation?._id || conversation?.id;
      if (!convoId) {
        console.error('🔍 Debug - Conversation object missing ID:', conversation);
        throw new Error('Conversation ID not available in response.');
      }

      console.log('🔍 Debug - Navigating to Chat with conversation ID:', convoId);
      navigation.navigate('Chat', { 
        conversationId: convoId,
        conversationTitle: food.title,
        otherUserName: food.postedByName
      });
    } catch (error) {
      console.error('🔍 Debug - Error in handleMessageUser:', error);
      Alert.alert('Error', `Failed to open conversation: ${error.message}`);
    }
  };

  const posterIdForOwnCheck = (
    (food?.postedBy && typeof food.postedBy === 'object' ? (food.postedBy._id || food.postedBy.id) : food?.postedBy) ||
    food?.postedById ||
    food?.ownerId ||
    food?.userId ||
    null
  );
  const isOwnFood = !!currentUser && (posterIdForOwnCheck === (currentUser?._id || currentUser?.id));

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 140 }}>
      <Image 
        source={{ uri: food.image || food.imageUrl || 'https://via.placeholder.com/300x200' }} 
        style={styles.image}
        resizeMode="cover"
      />
      
      <View style={styles.content}>
        <Text style={styles.title}>{food.title}</Text>
        
        <View style={styles.metaContainer}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Location</Text>
            <Text style={styles.metaValue}>{food.location}</Text>
          </View>
          
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Category</Text>
            <Text style={styles.metaValue}>{food.category}</Text>
          </View>
          
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>Expires</Text>
            <Text style={styles.metaValue}>
              {food.expiryDate ? new Date(food.expiryDate).toLocaleDateString() : 'No expiry date'}
            </Text>
          </View>
        </View>

        <Text style={styles.description}>{food.description}</Text>

        <View style={styles.pickupContainer}>
          <Text style={styles.pickupTitle}>Pickup Details</Text>
          <Text style={styles.pickupAddress}>{food.pickupAddress}</Text>
        </View>

        <View style={styles.userContainer}>
          <Image 
            source={{ uri: food.postedByAvatar || 'https://via.placeholder.com/50x50' }} 
            style={styles.userAvatar} 
          />
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{food.postedByName}</Text>
            <Text style={styles.postedTime}>
              Posted {formatTimeAgo(food.postedAt || food.createdAt)}
            </Text>
          </View>
        </View>

        {!isOwnFood && (
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={styles.messageButton}
              onPress={handleMessageUser}
            >
              <Text style={styles.messageButtonText}>Message User</Text>
            </TouchableOpacity>
          </View>
        )}

        {isOwnFood && (
          <View style={styles.ownFoodContainer}>
            <Text style={styles.ownFoodText}>
              This is your food listing. You can manage requests in your profile.
            </Text>
          </View>
        )}
      </View>


    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.pageBackground,
  },
  image: {
    width: '100%',
    height: 250,
    resizeMode: 'cover',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 16,
  },
  metaContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  metaItem: {
    flex: 1,
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 24,
    marginBottom: 20,
  },
  pickupContainer: {
    backgroundColor: Colors.cardBackground,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickupTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
  },
  pickupAddress: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  userContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.cardBackground,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  userAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 4,
  },
  postedTime: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  actionContainer: {
    marginTop: 20,
  },
  messageButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 16,
    borderRadius: 12,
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
  messageButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  ownFoodContainer: {
    backgroundColor: Colors.lightPrimary,
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  ownFoodText: {
    fontSize: 14,
    color: Colors.primary,
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default FoodDetailScreen; 