import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../utils/constants';
import { serviceRegistry } from '../services/serviceRegistry';
import { messagingService } from '../services/messagingService';

const ChatScreen = ({ route, navigation }) => {
  const { conversationId, conversationTitle, otherUserName } = route.params;
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [conversation, setConversation] = useState(null);
  
  const messagesScrollRef = useRef(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Check if service registry is ready before accessing services
    if (!serviceRegistry.isReady()) {
      console.log('Service registry not ready yet, skipping user data load');
      return;
    }

    try {
      const user = serviceRegistry.getAuthService().getCurrentUser();
      setCurrentUser(user);
      
      if (user) {
        loadMessages();
        initializeSocket();
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [conversationId]);

  // Set up real-time message listeners
  useEffect(() => {
    if (serviceRegistry.isReady() && currentUser) {
      // Listen for new messages
      messagingService.onNewMessage(handleNewMessage);
      
      // Initialize socket connection
      messagingService.initializeSocket().catch(console.error);
      
      return () => {
        messagingService.offNewMessage(handleNewMessage);
      };
    }
  }, [serviceRegistry.isReady(), currentUser]);

  const handleNewMessage = (data) => {
    console.log('🔔 New message received in chat:', data);
    
    if (data.conversationId === conversationId) {
      // Add new message to the list
      setMessages(prevMessages => [...prevMessages, data.message]);
      
      // Scroll to bottom
      setTimeout(() => {
        messagesScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
      // Mark messages as read
      markMessagesAsRead();
    }
  };

  const initializeSocket = () => {
    try {
      // Initialize Socket.IO connection
      messagingService.initializeSocket().then(socket => {
        socketRef.current = socket;
        console.log('🔌 Socket.IO connected in chat');
      }).catch(console.error);
    } catch (error) {
      console.error('Failed to initialize Socket.IO:', error);
    }
  };

  const loadMessages = async () => {
    try {
      setLoading(true);
      
      // Get conversation with messages
      const conversationData = await messagingService.getConversation(conversationId);
      setConversation(conversationData);
      
      if (conversationData && conversationData.messages) {
        setMessages(conversationData.messages);
      }
      
      // Mark messages as read
      markMessagesAsRead();
      
    } catch (error) {
      console.error('Error loading messages:', error);
      Alert.alert('Error', 'Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const markMessagesAsRead = async () => {
    try {
      if (currentUser) {
        await messagingService.markMessagesAsRead(conversationId, currentUser._id);
      }
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !currentUser) return;
    
    setSending(true);
    try {
      const messageData = await messagingService.sendMessage(
        conversationId,
        currentUser._id || currentUser.id,
        newMessage.trim()
      );
      
      // Add message to local state
      const ensuredMessage = {
        ...messageData,
        senderId: messageData?.senderId || (currentUser._id || currentUser.id),
        _id: messageData?._id || messageData?.id || `local-${Date.now()}`,
        text: messageData?.text || messageData?.message || newMessage.trim(),
      };
      setMessages(prevMessages => [...prevMessages, ensuredMessage]);
      setNewMessage('');
      
      // Scroll to bottom
      setTimeout(() => {
        messagesScrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
    } catch (error) {
      console.error('Error sending message:', error);
      Alert.alert('Error', 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  const formatTime = (timestamp) => {
    if (!timestamp) return '';
    
    const messageTime = new Date(timestamp);
    const now = new Date();
    const diffInMinutes = Math.floor((now - messageTime) / (1000 * 60));
    
    if (diffInMinutes < 1) {
      // Show the precise time (e.g., 3:41 PM) instead of "Just now"
      return messageTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    
    return messageTime.toLocaleDateString();
  };

  const renderMessage = ({ item, index }) => {
    const currentUserId = currentUser?._id || currentUser?.id;
    const messageSenderId = (
      item?.senderId ||
      (item?.sender && (item.sender._id || item.sender.id)) ||
      item?.from ||
      item?.authorId ||
      item?.userId ||
      item?.fromUserId ||
      null
    );
    const normalizeId = (v) => (v == null ? null : v.toString());
    const isOwnMessage = normalizeId(messageSenderId) === normalizeId(currentUserId);
    const showAvatar = index === 0 || 
      (index > 0 && messages[index - 1]?.senderId !== item.senderId);
    
    return (
      <View key={item._id} style={[
        styles.messageContainer,
        isOwnMessage ? styles.ownMessage : styles.otherMessage
      ]}>
        {!isOwnMessage && showAvatar && (
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(otherUserName?.[0] || '?').toUpperCase()}
              </Text>
            </View>
          </View>
        )}
        
        <View style={[
          styles.messageBubble,
          isOwnMessage ? styles.ownMessageBubble : styles.otherMessageBubble
        ]}>
          <Text style={[
            styles.messageText,
            isOwnMessage ? styles.ownMessageText : styles.otherMessageText
          ]}>
            {item.text}
          </Text>
          <Text style={[
            styles.messageTime,
            isOwnMessage ? styles.ownMessageTime : styles.otherMessageTime
          ]}>
            {formatTime(item.createdAt)}
          </Text>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading messages...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.text} />
        </TouchableOpacity>
        
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {conversationTitle || 'Chat'}
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {otherUserName || 'Unknown User'}
          </Text>
        </View>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="call" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton}>
            <Ionicons name="ellipsis-vertical" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={messagesScrollRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item._id || item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => messagesScrollRef.current?.scrollToEnd({ animated: false })}
        onLayout={() => messagesScrollRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Message Input */}
      <View style={styles.inputContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            value={newMessage}
            onChangeText={setNewMessage}
            multiline
            maxLength={500}
            placeholderTextColor={Colors.textSecondary}
          />
          
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!newMessage.trim() || sending) && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={!newMessage.trim() || sending}
          >
            {sending ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Ionicons name="send" size={20} color={Colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 30,
    paddingBottom: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: 12,
    marginRight: 12,
  },
  headerInfo: {
    flex: 1,
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  headerSubtitle: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: 8,
    marginLeft: 4,
  },
  messagesList: {
    flex: 1,
  },
  messagesContent: {
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-end',
  },
  ownMessage: {
    justifyContent: 'flex-end',
  },
  otherMessage: {
    justifyContent: 'flex-start',
  },
  avatarContainer: {
    marginRight: 8,
    marginBottom: 4,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  messageBubble: {
    maxWidth: '75%',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 18,
  },
  ownMessageBubble: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  otherMessageBubble: {
    backgroundColor: Colors.cardBackground,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 4,
  },
  ownMessageText: {
    color: Colors.white,
  },
  otherMessageText: {
    color: Colors.text,
  },
  messageTime: {
    fontSize: 12,
    lineHeight: 16,
  },
  ownMessageTime: {
    color: Colors.white,
    opacity: 0.8,
  },
  otherMessageTime: {
    color: Colors.textSecondary,
  },
  inputContainer: {
    backgroundColor: Colors.white,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.background,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text,
    maxHeight: 100,
    paddingVertical: 8,
    textAlignVertical: 'top',
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  sendButtonDisabled: {
    backgroundColor: Colors.textSecondary,
  },
});

export default ChatScreen;
