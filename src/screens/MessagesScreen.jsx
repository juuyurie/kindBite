import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Colors } from '../utils/constants';
import { serviceRegistry } from '../services/serviceRegistry';
import { messagingService } from '../services/messagingService';

const MessagesScreen = ({ navigation, route }) => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [didCleanupDemo, setDidCleanupDemo] = useState(false);

  useEffect(() => {
    // Check if service registry is ready before accessing services
    if (!serviceRegistry.isReady()) {
      console.log('Service registry not ready yet, skipping user data load');
      return;
    }

    try {
      const user = serviceRegistry.getAuthService().getCurrentUser();
      setCurrentUser(user);
      
      if (route.params?.conversationId) {
        handleOpenConversation(route.params.conversationId);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  }, [route.params]);

  useEffect(() => {
    if (currentUser && serviceRegistry.isReady()) {
      loadConversations();
      loadUnreadCount();
      
      // Initialize socket connection for real-time updates
      messagingService.initializeSocket().catch(console.error);
      
      // Set up real-time listeners
      messagingService.onNewMessage(handleNewMessage);
      messagingService.onFoodRequest(handleFoodRequestUpdate);
    }
  }, [currentUser, serviceRegistry.isReady()]);

  // Cleanup listeners on unmount
  useEffect(() => {
    return () => {
      messagingService.offNewMessage(handleNewMessage);
      messagingService.offFoodRequest(handleFoodRequestUpdate);
    };
  }, []);

  const handleNewMessage = (data) => {
    console.log('🔔 New message received:', data);
    
    // Update conversations list with new message
    setConversations(prevConversations => {
      const updatedConversations = prevConversations.map(conv => {
        if (conv._id === data.conversationId) {
          return {
            ...conv,
            lastMessage: data.message,
            lastMessageAt: new Date().toISOString()
          };
        }
        return conv;
      });
      
      // Sort by last message time
      return updatedConversations.sort((a, b) => 
        new Date(b.lastMessageAt) - new Date(a.lastMessageAt)
      );
    });
    
    // Update unread count
    loadUnreadCount();
  };

  const handleFoodRequestUpdate = (data) => {
    console.log('🔔 Food request update received:', data);
    
    // Refresh conversations when food requests change
    if (data.type === 'newRequest' || data.type === 'requestAccepted' || 
        data.type === 'requestRejected' || data.type === 'requestCancelled') {
      loadConversations();
    }
  };

  const loadConversations = async () => {
    try {
      if (!currentUser) return;
      
      const userConversations = await messagingService.getConversations(currentUser._id);
      setConversations(userConversations);
      
      // Calculate total unread count
      const totalUnread = userConversations.reduce((total, conv) => total + (conv.unreadCount || 0), 0);
      setUnreadCount(totalUnread);

      // One-time cleanup: delete conversations with demo user
      if (!didCleanupDemo) {
        try {
          const demoConvs = (userConversations || []).filter(conv => {
            const other = conv.otherUser || conv.participants?.find(p => p && p._id && p._id.toString() !== (currentUser?._id || '').toString());
            const otherName = (other?.name || other?.firstName || '').toLowerCase();
            const foodTitle = (conv.foodTitle || '').toLowerCase();
            return otherName.includes('demo') || foodTitle.includes('demo');
          });
          for (const conv of demoConvs) {
            try {
              await messagingService.deleteConversation(conv._id);
              console.log('🗑️ Deleted demo conversation:', conv._id);
            } catch (e) {
              console.warn('Could not delete demo conversation', conv._id, e?.message || e);
            }
          }
          if (demoConvs.length > 0) {
            // Refresh local list after deletions
            const refreshed = await messagingService.getConversations(currentUser._id);
            setConversations(refreshed);
            const refreshedUnread = refreshed.reduce((total, conv) => total + (conv.unreadCount || 0), 0);
            setUnreadCount(refreshedUnread);
          }
        } finally {
          setDidCleanupDemo(true);
        }
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
      Alert.alert('Error', 'Failed to load conversations');
    } finally {
      setLoading(false);
    }
  };

  const loadUnreadCount = async () => {
    try {
      if (!currentUser) return;
      
      const count = await messagingService.getUnreadCount(currentUser._id);
      setUnreadCount(count);
    } catch (error) {
      console.error('Error loading unread count:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadConversations();
    await loadUnreadCount();
    setRefreshing(false);
  };

  const handleOpenConversation = async (conversationId) => {
    try {
      const conversation = await messagingService.getConversation(conversationId);
      if (conversation) {
        // Find the other participant
        const otherUser = conversation.participants.find(p => p._id.toString() !== currentUser._id.toString());
        // Mark messages as read before navigating
        try {
          await messagingService.markMessagesAsRead(conversation._id, currentUser._id);
          // Update local unread counts immediately
          setConversations(prev => prev.map(c => c._id === conversation._id ? { ...c, unreadCount: 0 } : c));
          setUnreadCount(prev => Math.max(0, prev - (conversation.unreadCount || 0)));
        } catch (e) {
          console.warn('Could not mark messages as read:', e?.message || e);
        }
        
        navigation.navigate('Chat', {
          conversationId: conversation._id,
          conversationTitle: conversation.foodTitle || 'Chat',
          otherUserName: otherUser?.name || otherUser?.firstName || 'Unknown User'
        });
      }
    } catch (error) {
      console.error('Error opening conversation:', error);
      Alert.alert('Error', 'Could not open conversation');
    }
  };

  const formatTimeAgo = (timestamp) => {
    if (!timestamp) return '';
    
    const now = new Date();
    const messageTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - messageTime) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      // Show the actual time sent (e.g., 3:41 PM) instead of "Just now"
      return messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) return '1d ago';
    return `${diffInDays}d ago`;
  };

  const getInitials = (name) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const renderConversationItem = ({ item, index }) => {
    const otherUser = item.otherUser || item.participants?.find(p => p._id.toString() !== currentUser?._id.toString());
    const lastMessage = item.lastMessage || item.messages?.[item.messages.length - 1];
    const hasUnread = (item.unreadCount || 0) > 0;
    
    return (
      <TouchableOpacity
        style={[styles.conversationItem, hasUnread && styles.unreadConversation]}
        onPress={() => handleOpenConversation(item._id)}
        activeOpacity={0.7}
      >
        <View style={styles.avatarContainer}>
          {otherUser?.avatar ? (
            <Image source={{ uri: otherUser.avatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>{getInitials(otherUser?.name || otherUser?.firstName)}</Text>
            </View>
          )}
          {hasUnread && <View style={styles.unreadBadge} />}
        </View>
        
        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={styles.otherUserName} numberOfLines={1}>
              {otherUser?.firstName || otherUser?.name || 'Unknown User'}
            </Text>
            <Text style={styles.lastMessageTime}>
              {formatTimeAgo(lastMessage?.createdAt || item.lastMessageAt)}
            </Text>
          </View>
          
          <Text style={styles.lastMessageText} numberOfLines={1}>
            {lastMessage?.text || ''}
          </Text>
        </View>
        
        <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading conversations...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Messages</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {unreadCount > 0 && (
            <View style={styles.unreadCountBadge}>
              <Text style={styles.unreadCountText}>{unreadCount}</Text>
            </View>
          )}
          <TouchableOpacity
            accessibilityLabel="Refresh messages"
            style={styles.refreshButton}
            onPress={onRefresh}
          >
            <Ionicons name="refresh" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {conversations.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="chatbubbles-outline" size={64} color={Colors.textSecondary} />
          <Text style={styles.emptyStateTitle}>No conversations yet</Text>
          <Text style={styles.emptyStateSubtitle}>
            Start a conversation by requesting food or responding to requests
          </Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          renderItem={renderConversationItem}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          contentContainerStyle={styles.conversationsList}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text,
  },
  unreadCountBadge: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  unreadCountText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: 'bold',
  },
  refreshButton: {
    padding: 8,
    marginLeft: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textSecondary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  conversationsList: {
    paddingVertical: 16,
  },
  conversationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: Colors.white,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  unreadConversation: {
    backgroundColor: Colors.lightPrimary,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
  avatarPlaceholder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  unreadBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  conversationContent: {
    flex: 1,
    marginRight: 16,
  },
  conversationHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  otherUserName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginRight: 8,
    textAlign: 'center',
  },
  lastMessageTime: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  lastMessageText: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 4,
    lineHeight: 18,
  },
  foodTitle: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500',
  },
});

export default MessagesScreen;