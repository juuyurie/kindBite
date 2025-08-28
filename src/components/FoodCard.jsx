import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, ImageBackground } from 'react-native';
import { Colors, AppConstants } from '../utils/constants';

const FoodCard = ({ food, onPress, currentUserId }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Set image as loaded initially since React Native handles image loading
  useEffect(() => {
    if (food.image || food.imageUrl) {
      setImageLoaded(true);
    }
  }, [food.image, food.imageUrl]);

  const formatTimeAgo = useCallback((timestamp) => {
    const now = new Date();
    const posted = new Date(timestamp);
    const diffInHours = Math.floor((now - posted) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays}d ago`;
  }, []);

  const getStatusColor = useCallback((status) => {
    switch (status) {
      case 'available':
        return Colors.success;
      case 'requested':
        return Colors.warning;
      case 'claimed':
        return Colors.primary;
      case 'expired':
        return Colors.error;
      default:
        return Colors.gray;
    }
  }, []);

  const getStatusIcon = useCallback((status) => {
    switch (status) {
      case 'available':
        return '✅';
      case 'requested':
        return '⏳';
      case 'claimed':
        return '🎯';
      case 'expired':
        return '⏰';
      default:
        return '❓';
    }
  }, []);

  // Memoize image source to prevent unnecessary re-renders
  const memoizedImageSource = useMemo(() => {
    if (imageError) return 'https://via.placeholder.com/300x200';
    return food.image || food.imageUrl || 'https://via.placeholder.com/300x200';
  }, [food.image, food.imageUrl, imageError]);

  const memoizedTimeAgo = useMemo(() => {
    return formatTimeAgo(food.createdAt || food.postedAt);
  }, [food.createdAt, food.postedAt]);

  const memoizedStatusColor = useMemo(() => {
    return getStatusColor(food.status);
  }, [food.status]);

  const memoizedStatusIcon = useMemo(() => {
    return getStatusIcon(food.status);
  }, [food.status]);

  const handleImageError = useCallback((error) => {
    console.log('Image load error for food:', food.id, 'Error:', error);
    setImageError(true);
  }, [food.id]);

  const handleImageLoad = useCallback(() => {
    console.log('Image loaded successfully for food:', food.id, 'Source:', memoizedImageSource);
    setImageError(false);
    setImageLoaded(true);
  }, [food.id, memoizedImageSource]);

  const handlePress = useCallback(() => {
    onPress(food);
  }, [onPress, food]);

  // Show loading placeholder while image is loading
  if (!imageLoaded && !imageError) {
    return (
      <TouchableOpacity style={styles.card} onPress={handlePress}>
        <View style={[styles.image, styles.imagePlaceholder]}>
          <Text style={styles.placeholderText}>Loading...</Text>
        </View>
        <View style={styles.content}>
          <Text style={styles.title}>{food.title}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={styles.card} onPress={handlePress}>
      <Image 
        source={{ uri: memoizedImageSource }} 
        style={styles.image}
        onError={handleImageError}
        onLoad={handleImageLoad}
        resizeMode="cover"
        loading="lazy"
        fadeDuration={0}
      />
      
      {/* Status Badge */}
      <View style={[styles.statusBadge, { backgroundColor: memoizedStatusColor }]}>
        <Text style={styles.statusText}>{food.status.charAt(0).toUpperCase() + food.status.slice(1)}</Text>
      </View>
      
      {/* My Post Badge moved into header to align with title */}
      
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{food.title}</Text>
          {currentUserId && food.postedBy === currentUserId && (
            <View style={styles.ownFoodIndicator}>
              <Text style={styles.ownFoodText}>My Post</Text>
            </View>
          )}
        </View>
        
        {/* Category Badge */}
        {food.category && (
          <View style={styles.category}>
            <Text style={styles.categoryText}>{food.category}</Text>
          </View>
        )}
        
        <Text style={styles.description} numberOfLines={2}>
          {food.description}
        </Text>
        
        <View style={styles.meta}>
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>📍</Text>
            <Text style={styles.metaValue}>{food.location || 'Location not specified'}</Text>
          </View>
          
          <View style={styles.metaItem}>
            <Text style={styles.metaLabel}>⏰</Text>
            <Text style={styles.metaValue}>
              {memoizedTimeAgo}
            </Text>
          </View>
        </View>
        
        <View style={styles.footer}>
          <View style={styles.userInfo}>
            <Image 
              source={{ uri: food.postedByAvatar || 'https://via.placeholder.com/32x32' }} 
              style={styles.userAvatar} 
            />
            <View style={styles.userDetails}>
              <Text style={styles.userName}>{food.postedByName || 'Anonymous'}</Text>
              <Text style={styles.postedTime}>
                Expires: {food.expiryDate ? new Date(food.expiryDate).toLocaleDateString() : 'No expiry date'}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBackground,
    borderRadius: 12,
    marginHorizontal: 16,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  image: {
    width: '100%',
    height: 200,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.lightGray,
  },
  placeholderText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 12,   // slightly tighter top to pull title up
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 60,
    alignItems: 'center',
    marginBottom: 6,
  },
  statusAvailable: {
    backgroundColor: Colors.success,
  },
  statusRequested: {
    backgroundColor: Colors.warning,
  },
  statusClaimed: {
    backgroundColor: Colors.primary,
  },
  statusText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  description: {
    fontSize: 14,
    color: Colors.primary,
    lineHeight: 20,
    marginBottom: 12,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaItem: {
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    color: Colors.primary,
    marginBottom: 2,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  category: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 24,
  },
  userAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 8,
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  postedTime: {
    fontSize: 12,
    color: Colors.primary,
  },
  actionButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  actionButtonDisabled: {
    backgroundColor: Colors.textSecondary,
  },
  ownFoodIndicator: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-end',
    marginTop: 0,     // you can use 4–6 if you prefer spacing here instead of on statusBadge
    marginBottom: 0,  // remove space before the title
  },
  ownFoodText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default FoodCard; 