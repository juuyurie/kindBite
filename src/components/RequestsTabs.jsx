import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../utils/constants';
import { serviceRegistry } from '../services/serviceRegistry';
import { messagingService } from '../services/messagingService';

const RequestsTabs = ({ 
  currentUser, 
  onRefresh, 
  navigation 
}) => {
  const [activeTab, setActiveTab] = useState('pending');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [responseMessage, setResponseMessage] = useState('');
  const [responding, setResponding] = useState(false);
  const [actionType, setActionType] = useState(''); // 'accept' or 'reject'

  useEffect(() => {
    // Check if service registry is ready before loading requests
    if (serviceRegistry.isReady()) {
      loadRequests();
    }
  }, [activeTab]);

  // Set up real-time listeners
  useEffect(() => {
    if (serviceRegistry.isReady() && currentUser) {
      // Listen for new food requests
      messagingService.onFoodRequest(handleFoodRequestUpdate);
      
      // Initialize socket connection
      messagingService.initializeSocket().catch(console.error);
      
      return () => {
        messagingService.offFoodRequest(handleFoodRequestUpdate);
      };
    }
  }, [serviceRegistry.isReady(), currentUser]);

  const handleFoodRequestUpdate = (data) => {
    console.log('🔔 Food request update received:', data);
    
    // Refresh requests when we receive updates
    if (data.type === 'newRequest' || data.type === 'requestAccepted' || 
        data.type === 'requestRejected' || data.type === 'requestCancelled') {
      loadRequests();
    }
  };

  const loadRequests = async () => {
    setLoading(true);
    try {
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        console.log('Service registry not ready yet, skipping requests load');
        setLoading(false);
        return;
      }
      
      // Debug: Check current user data
      console.log('🔍 Current user in RequestsTabs:', currentUser);
      console.log('🔍 Current user ID:', currentUser?._id || currentUser?.id);
      
      if (!currentUser || (!currentUser._id && !currentUser.id)) {
        console.error('❌ No valid user ID found:', currentUser);
        Alert.alert('Error', 'User not properly authenticated. Please log in again.');
        setLoading(false);
        return;
      }
      
      const foodService = serviceRegistry.getFoodService();
      
      let type = 'all';
      if (activeTab === 'pending') {
        type = 'owner'; // Get requests where user is the owner
      } else if (activeTab === 'history') {
        type = 'all'; // Get all requests (both as owner and requester)
      }
      
      // Use the available user ID
      const userId = currentUser._id || currentUser.id;
      console.log('🔍 Using user ID for requests:', userId);
      
      const data = await foodService.getFoodRequests(type);
      
      // Filter based on active tab
      let filteredRequests = data;
      if (activeTab === 'pending') {
        filteredRequests = data.filter(req => req.status === 'pending');
      } else if (activeTab === 'history') {
        filteredRequests = data.filter(req => 
          ['accepted', 'rejected', 'cancelled'].includes(req.status)
        );
      }
      
      console.log('✅ Loaded requests:', filteredRequests.length);
      setRequests(filteredRequests);
    } catch (error) {
      console.error('Error loading requests:', error);
      Alert.alert('Error', 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (request) => {
    setSelectedRequest(request);
    setActionType('accept');
    setShowResponseModal(true);
  };

  const handleRejectRequest = async (request) => {
    setSelectedRequest(request);
    setActionType('reject');
    setShowResponseModal(true);
  };

  const handleSendResponse = async () => {
    if (!selectedRequest) return;
    
    setResponding(true);
    try {
      const foodService = serviceRegistry.getFoodService();
      
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
        setResponding(false);
        return;
      }
      
      if (actionType === 'accept') {
        await foodService.acceptRequest(selectedRequest.foodId._id, selectedRequest._id, responseMessage);
        Alert.alert('Success', 'Request accepted!');
      } else if (actionType === 'reject') {
        await foodService.rejectRequest(selectedRequest.foodId._id, selectedRequest._id, responseMessage);
        Alert.alert('Success', 'Request rejected.');
      }
      
      setShowResponseModal(false);
      setResponseMessage('');
      setSelectedRequest(null);
      setActionType('');
      loadRequests();
      if (onRefresh) onRefresh();
    } catch (error) {
      console.error('Error responding to request:', error);
      Alert.alert('Error', error.message);
    } finally {
      setResponding(false);
    }
  };

  const handleOpenChat = async (request) => {
    try {
      if (!currentUser) {
        Alert.alert('Error', 'Please log in to open chat');
        return;
      }

      // Get or create conversation
      const conversation = await messagingService.getOrCreateConversation(
        request.foodId._id,
        currentUser._id,
        request.requesterId._id
      );

      if (conversation) {
        navigation.navigate('Chat', {
          conversationId: conversation._id,
          conversationTitle: request.foodId.title,
          otherUserName: request.requesterId.name || request.requesterId.firstName
        });
      } else {
        Alert.alert('Error', 'Could not create conversation');
      }
    } catch (error) {
      console.error('Error opening chat:', error);
      Alert.alert('Error', 'Could not open chat');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return Colors.warning;
      case 'accepted': return Colors.success;
      case 'rejected': return Colors.error;
      case 'cancelled': return Colors.textSecondary;
      default: return Colors.textSecondary;
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'pending': return 'Pending';
      case 'accepted': return 'Accepted';
      case 'rejected': return 'Rejected';
      case 'cancelled': return 'Cancelled';
      default: return status;
    }
  };

  const getRequestTitle = (request) => {
    if (activeTab === 'pending') {
      return `Request from ${request.requesterId?.name || request.requesterId?.firstName || 'Unknown'}`;
    } else {
      return `Request for ${request.foodId?.title || 'Unknown Food'}`;
    }
  };

  const getRequestSubtitle = (request) => {
    if (activeTab === 'pending') {
      return request.foodId?.title || 'Unknown Food';
    } else {
      return request.ownerId?.name || request.ownerId?.firstName || 'Unknown Owner';
    }
  };

  const renderRequestItem = (request) => {
    const isOwner = activeTab === 'pending';
    const otherUser = isOwner ? request.requesterId : request.ownerId;
    const food = request.foodId;

    return (
      <View key={request._id} style={styles.requestItem}>
        <View style={styles.requestHeader}>
          <View style={styles.userInfo}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {(otherUser?.firstName?.[0] || otherUser?.name?.[0] || '?').toUpperCase()}
              </Text>
            </View>
            <View style={styles.userDetails}>
              <Text style={styles.userName}>
                {otherUser?.firstName || otherUser?.name || 'Unknown User'}
              </Text>
              <Text style={styles.foodTitle}>{food?.title || 'Unknown Food'}</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(request.status) }]}>
            <Text style={styles.statusText}>{getStatusText(request.status)}</Text>
          </View>
        </View>

        <View style={styles.requestContent}>
          <Text style={styles.messageText}>{request.message}</Text>
          {request.responseMessage && (
            <View style={styles.responseContainer}>
              <Text style={styles.responseLabel}>Response:</Text>
              <Text style={styles.responseText}>{request.responseMessage}</Text>
            </View>
          )}
          <Text style={styles.timestamp}>
            {new Date(request.createdAt).toLocaleDateString()}
          </Text>
        </View>

        {request.status === 'pending' && isOwner && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.acceptButton]}
              onPress={() => handleAcceptRequest(request)}
            >
              <Ionicons name="checkmark" size={16} color="white" />
              <Text style={styles.actionButtonText}>Accept</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.rejectButton]}
              onPress={() => handleRejectRequest(request)}
            >
              <Ionicons name="close" size={16} color="white" />
              <Text style={styles.actionButtonText}>Reject</Text>
            </TouchableOpacity>
          </View>
        )}

        {request.status !== 'pending' && (
          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => handleOpenChat(request)}
          >
            <Ionicons name="chatbubbles" size={16} color={Colors.primary} />
            <Text style={styles.chatButtonText}>Open Chat</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading requests...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'pending' && styles.activeTab]}
          onPress={() => setActiveTab('pending')}
        >
          <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>
            Pending ({requests.filter(r => r.status === 'pending').length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            History ({requests.filter(r => r.status !== 'pending').length})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Requests List */}
      <ScrollView style={styles.requestsList} showsVerticalScrollIndicator={false}>
        {requests.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyStateText}>
              {activeTab === 'pending' 
                ? 'No pending requests' 
                : 'No request history'}
            </Text>
          </View>
        ) : (
          requests.map(renderRequestItem)
        )}
      </ScrollView>

      {/* Response Modal */}
      <Modal
        visible={showResponseModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowResponseModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {actionType === 'accept' ? 'Accept Request' : 'Reject Request'}
            </Text>
            
            <TextInput
              style={styles.responseInput}
              placeholder="Add a message (optional)"
              value={responseMessage}
              onChangeText={setResponseMessage}
              multiline
              numberOfLines={3}
            />
            
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => setShowResponseModal(false)}
                disabled={responding}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.modalButton, actionType === 'accept' ? styles.acceptButton : styles.rejectButton]}
                onPress={handleSendResponse}
                disabled={responding}
              >
                {responding ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={styles.actionButtonText}>
                    {actionType === 'accept' ? 'Accept' : 'Reject'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 12,
    margin: 16,
    padding: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  activeTab: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  activeTabText: {
    color: Colors.white,
  },
  requestsList: {
    flex: 1,
    paddingHorizontal: 16,
  },
  requestItem: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 2,
  },
  foodTitle: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  requestContent: {
    marginBottom: 16,
  },
  messageText: {
    fontSize: 14,
    color: Colors.text,
    lineHeight: 20,
    marginBottom: 8,
  },
  responseContainer: {
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  responseLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  responseText: {
    fontSize: 14,
    color: Colors.text,
    fontStyle: 'italic',
  },
  timestamp: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  acceptButton: {
    backgroundColor: Colors.success,
  },
  rejectButton: {
    backgroundColor: Colors.error,
  },
  actionButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.primary,
    gap: 8,
  },
  chatButtonText: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '600',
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
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyStateText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  responseInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 24,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelButtonText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default RequestsTabs;
