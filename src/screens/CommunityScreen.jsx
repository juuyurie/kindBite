import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  RefreshControl,
  Alert,
  Dimensions,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, AppConstants } from '../utils/constants';
import CommunityService from '../services/communityService';
import SplashImage from '../../assets/splash.png';
import AppIcon from '../../assets/icon.png';
import FoodWasteHeader from '../../assets/food-waste-header.png';
import FoodWasteHeader2 from '../../assets/food-waste-header2.png';
import Event1Image from '../../assets/event1.png';
import Event2Image from '../../assets/event2.png';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { testBackendConnection } from '../config/api';

const { width, height } = Dimensions.get('window');

const CommunityScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [userToken, setUserToken] = useState(null);
  const [backendConnected, setBackendConnected] = useState(false);
  const [showResourceContent, setShowResourceContent] = useState(false);
  const [selectedResourceContent, setSelectedResourceContent] = useState(null);

  const communityService = new CommunityService();

  // Community info resources data
  const communityResources = [
    {
      _id: 'resource-1',
      name: 'Food Waste Facts & Tips',
      description: 'Quick facts and practical tips to help reduce food waste at home.',
      headerImageLocal: FoodWasteHeader,
      image: 'https://via.placeholder.com/100x100/4CAF50/FFFFFF?text=🌱',
      category: 'Education',
      content: [
        {
          title: 'Victorian Households Waste 300kg of Food Each Year',
          body: 'The average Victorian household discards around 300 kg of food annually — the equivalent of 1 in 5 shopping bags. Wasting food isn\'t just costly; it contributes to greenhouse gas emissions. Small changes at home can make a big difference.',
          illustration: '🛍️'
        },
        {
          title: 'Keep Herbs Fresh Longer',
          body: 'Place fresh herbs in a jar of water (like flowers) and cover loosely with a plastic bag. This simple trick keeps herbs vibrant for days, helping you cut waste and enjoy fresher meals.',
          illustration: '🌿'
        }
      ]
    },
    {
      _id: 'resource-2',
      name: 'Local Food Resources (Victoria)',
      description: 'Find food banks, community fridges, and hubs in Victoria where you can share or access surplus food.',
      headerImageLocal: FoodWasteHeader2,
      image: 'https://via.placeholder.com/100x100/2196F3/FFFFFF?text=🏠',
      category: 'Resources',
      content: [
        {
          title: 'Foodbank Victoria',
          body: 'Foodbank Victoria provides over 23.8 million meals annually through 500+ charity partners and 1,000 schools, supporting more than 65,000 people every day. They are a lifeline for fresh and culturally diverse food across the state.',
          illustration: '🏪'
        },
        {
          title: 'OzHarvest Hub – Southeast Melbourne',
          body: 'OzHarvest recently opened a hub in Hallam, supplying an extra 6,000 meals weekly and supporting 12 local charities in Frankston, Casey, and Greater Dandenong. It\'s a vital boost for communities in need.',
          illustration: '🚚'
        }
      ]
    }
  ];

  // (No animated illustrations)

  // Load user token and initialize data
  useEffect(() => {
    loadUserToken();
    checkBackendConnection();
    // Initialize resources directly
    setResources(communityResources);
    loadData();
  }, []);

  // Suppress VirtualizedList warnings
  useEffect(() => {
    // Suppress console warnings about VirtualizedList keys
    const originalWarn = console.warn;
    console.warn = (...args) => {
      if (args[0] && typeof args[0] === 'string' && args[0].includes('VirtualizedList')) {
        console.log('🚫 Suppressed VirtualizedList warning:', args[0]);
        return;
      }
      originalWarn.apply(console, args);
    };

    return () => {
      console.warn = originalWarn;
    };
  }, []);

  // Monitor arrays for data integrity issues
  useEffect(() => {
    if (events.length > 0) {
      const invalidEvents = events.filter(event => !event || !event._id);
      if (invalidEvents.length > 0) {
        console.warn('⚠️ Found events without _id:', invalidEvents);
      }
      console.log('📊 Events array status:', {
        total: events.length,
        valid: events.filter(e => e && e._id).length,
        invalid: invalidEvents.length,
        sampleIds: events.slice(0, 3).map(e => e?._id)
      });
    }
  }, [events]);

  useEffect(() => {
    if (resources.length > 0) {
      const invalidResources = resources.filter(resource => !resource || !resource._id);
      if (invalidResources.length > 0) {
        console.warn('⚠️ Found resources without _id:', invalidResources);
      }
      console.log('📊 Resources array status:', {
        total: resources.length,
        valid: resources.filter(r => r && r._id).length,
        invalid: invalidResources.length,
        sampleIds: resources.slice(0, 3).map(r => r?._id)
      });
    }
  }, [resources]);

  const loadUserToken = async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        setUserToken(token);
        communityService.setAuthToken(token);
      }
    } catch (error) {
      console.error('Failed to load user token:', error);
    }
  };

  // ===== Recurring Events Helpers =====
  const getNthWeekdayOfMonth = (year, monthIndexZeroBased, weekdayIndex0Sun, n) => {
    const firstOfMonth = new Date(year, monthIndexZeroBased, 1);
    const firstWeekday = firstOfMonth.getDay();
    const delta = (weekdayIndex0Sun - firstWeekday + 7) % 7;
    const day = 1 + delta + (n - 1) * 7;
    return new Date(year, monthIndexZeroBased, day);
  };

  const getNextForRule = (getDateForMonthFn) => {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const candidate = getDateForMonthFn(y, m);
    if (candidate >= new Date(now.getFullYear(), now.getMonth(), now.getDate())) return candidate;
    return getDateForMonthFn(y, m + 1);
  };

  const formatDateLong = (d) => d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

  const getEventHeaderImage = (eventItem) => {
    const title = (eventItem?.title || '').toLowerCase();
    if (title.includes('cooking for a cause')) return Event1Image;
    if (title.includes('food rescue')) return Event2Image;
    return null;
  };

  const buildRecurringCommunityEvents = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    // Find first Sunday of current or next month
    let firstSunday = new Date(currentYear, currentMonth, 1);
    while (firstSunday.getDay() !== 0) {
      firstSunday.setDate(firstSunday.getDate() + 1);
    }
    
    // If first Sunday has passed, move to next month
    if (firstSunday <= now) {
      firstSunday = new Date(currentYear, currentMonth + 1, 1);
      while (firstSunday.getDay() !== 0) {
        firstSunday.setDate(firstSunday.getDate() + 1);
      }
    }
    
    // Find second Sunday of current or next month
    let secondSunday = new Date(firstSunday);
    secondSunday.setDate(secondSunday.getDate() + 7);
    
    // If second Sunday has passed, move to next month
    if (secondSunday <= now) {
      secondSunday = new Date(currentYear, currentMonth + 1, 1);
      secondSunday.setDate(secondSunday.getDate() + 7);
      while (secondSunday.getDay() !== 0) {
        secondSunday.setDate(secondSunday.getDate() + 1);
      }
    }
    
    const firstSundayThisOrNext = firstSunday;
    const secondSundayThisOrNext = secondSunday;

    const cooking = {
      _id: 'recurring-cooking-first-sun',
      title: '🍲 Cooking for a Cause',
      description: 'Join us in the kitchen to turn rescued food into delicious meals for the community. No cooking skills needed — just bring your energy and kindness.',
      attendeeCount: 0,
      isJoined: false,
      category: 'Community',
      formattedDate: formatDateLong(firstSundayThisOrNext),
      time: '10:00 AM',
      maxAttendees: 50,
      location: 'Community Center',
      imageLocal: Event1Image,
      isSynthetic: true,
    };

    const rescue = {
      _id: 'recurring-rescue-second-sun',
      title: '🚚 Food Rescue & Redistribution Day',
      description: 'Be part of the rescue team! Help collect unsold food from local cafes and markets, then sort and share it with people who need it most.',
      attendeeCount: 0,
      isJoined: false,
      category: 'Community',
      formattedDate: formatDateLong(secondSundayThisOrNext),
      time: '10:00 AM',
      maxAttendees: 50,
      location: 'Community Center',
      imageLocal: Event2Image,
      isSynthetic: true,
    };

    return [cooking, rescue];
  };

  const checkBackendConnection = async () => {
    try {
      const isConnected = await testBackendConnection();
      setBackendConnected(isConnected);
    } catch (error) {
      console.error('Failed to check backend connection:', error);
      setBackendConnected(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        loadEvents(),
        loadResources()
      ]);
    } catch (error) {
      console.error('Failed to load community data:', error);
      
      // Check if it's a network or connection error
      if (error.message.includes('Network request failed') || 
          error.message.includes('fetch') ||
          error.message.includes('Server error')) {
        Alert.alert(
          'Connection Issue', 
          'Unable to connect to the server. The app will show sample data for now. Please check your connection and try again.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Error', 
          'Failed to load community data. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const loadEvents = async () => {
    try {
      const eventsData = await communityService.getEvents();
      console.log('🔍 Raw events data:', eventsData);
      
      // Filter out any invalid items and ensure _id exists
      const validEvents = eventsData.filter(event => event && event._id);
      
      // Remove deprecated 'Community Food Drive' if it exists from any source
      const filteredEvents = validEvents.filter(e => !(e.title && /community\s*food\s*drive/i.test(e.title)));
      console.log('✅ Valid events with _id:', filteredEvents.length);
      console.log('🔍 First event structure:', filteredEvents[0]);
      
      // Fetch events the current user is attending to restore isJoined across sessions
      let attendingSet = new Set();
      try {
        const myAttending = await communityService.getMyEvents('attending');
        attendingSet = new Set((myAttending || []).map(ev => ev._id?.toString()));
      } catch (e) {
        console.warn('⚠️ Could not load user attending events:', e?.message || e);
      }

      const withJoined = filteredEvents.map(ev => ({
        ...ev,
        isJoined: attendingSet.has((ev._id || ev.id || '').toString()) || !!ev.isJoined,
      }));

      // Use backend events only to avoid duplicates
      setEvents(withJoined);
    } catch (error) {
      console.error('Failed to load events:', error);
      // Backend failed; show empty to avoid mixing with local placeholders
      setEvents([]);
    }
  };

  const loadResources = async () => {
    try {
      // Set resources directly - no backend loading needed
      console.log('📚 Setting community resources:', communityResources.length);
      setResources(communityResources);
    } catch (error) {
      console.error('Failed to load resources:', error);
      // If there's an error, still show resources
      console.log('📚 Fallback: Setting resources:', communityResources.length);
      setResources(communityResources);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // Force clear resources and reload
    setResources([]);
    await Promise.all([
      checkBackendConnection(),
      loadData()
    ]);
    setRefreshing(false);
  }, []);

  // Ensure auth token is present before protected calls
  const ensureAuthToken = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        setUserToken(token);
        communityService.setAuthToken(token);
        return token;
      }
      return null;
    } catch {
      return null;
    }
  }, [communityService]);

  // Event handlers
  const handleJoinEvent = async (eventId) => {
    try {
      const token = await ensureAuthToken();
      if (!token) {
        Alert.alert('Login required', 'Please log in to join events.');
        return;
      }
      const target = events.find(e => e._id === eventId);
      if (!target) {
        throw new Error('Event not found');
      }

      // Call backend to persist join
      const response = await communityService.joinEvent(eventId);
      
      // Update local state with data from backend response
      if (response && response.attendeeCount !== undefined) {
        setEvents(prev => prev.map(e => {
          if (e._id !== eventId) return e;
          return { 
            ...e, 
            isJoined: true, 
            attendeeCount: response.attendeeCount 
          };
        }));
      } else {
        // Fallback: increment locally if backend doesn't return count
        setEvents(prev => prev.map(e => {
          if (e._id !== eventId) return e;
          return { 
            ...e, 
            isJoined: true, 
            attendeeCount: (e.attendeeCount || 0) + 1 
          };
        }));
      }

      // Update AsyncStorage for Profile screen display
      const updatedEvents = events.map(e => {
        if (e._id !== eventId) return e;
        const newCount = response?.attendeeCount ?? (e.attendeeCount || 0) + 1;
        return { 
          ...e, 
          isJoined: true, 
          attendeeCount: newCount 
        };
      });
      
      const joined = updatedEvents.filter(e => e.isJoined).map(e => ({
        _id: e._id,
        title: e.title,
        formattedDate: e.formattedDate || (e.date ? new Date(e.date).toLocaleDateString() : null),
        time: e.time || '10:00 AM',
        location: e.location || 'Community Center',
        attendeeCount: e.attendeeCount || 0,
        maxAttendees: e.maxAttendees || 50,
      }));
      
      await AsyncStorage.setItem('joined_events', JSON.stringify(joined));
      
    } catch (error) {
      console.error('Failed to join event:', error);
      Alert.alert('Error', error.message || 'Failed to join event');
    }
  };

  const handleLeaveEvent = async (eventId) => {
    try {
      const token = await ensureAuthToken();
      if (!token) {
        Alert.alert('Login required', 'Please log in to update your attendance.');
        return;
      }
      const target = events.find(e => e._id === eventId);
      if (!target) {
        throw new Error('Event not found');
      }

      // Call backend to persist leave
      const response = await communityService.leaveEvent(eventId);
      
      // Update local state with data from backend response
      if (response && response.attendeeCount !== undefined) {
        setEvents(prev => prev.map(e => {
          if (e._id !== eventId) return e;
          return { 
            ...e, 
            isJoined: false, 
            attendeeCount: response.attendeeCount 
          };
        }));
      } else {
        // Fallback: decrement locally if backend doesn't return count
        setEvents(prev => prev.map(e => {
          if (e._id !== eventId) return e;
          return { 
            ...e, 
            isJoined: false, 
            attendeeCount: Math.max(0, (e.attendeeCount || 0) - 1) 
          };
        }));
      }

      // Update AsyncStorage for Profile screen display
      const updatedEvents = events.map(e => {
        if (e._id !== eventId) return e;
        const newCount = response?.attendeeCount ?? Math.max(0, (e.attendeeCount || 0) - 1);
        return { 
          ...e, 
          isJoined: false, 
          attendeeCount: newCount 
        };
      });
      
      const joined = updatedEvents.filter(e => e.isJoined).map(e => ({
        _id: e._id,
        title: e.title,
        formattedDate: e.formattedDate || (e.date ? new Date(e.date).toLocaleDateString() : null),
        time: e.time || '10:00 AM',
        location: e.location || 'Community Center',
        attendeeCount: e.attendeeCount || 0,
        maxAttendees: e.maxAttendees || 50,
      }));
      
      await AsyncStorage.setItem('joined_events', JSON.stringify(joined));
      
    } catch (error) {
      console.error('Failed to leave event:', error);
      Alert.alert('Error', error.message || 'Failed to leave event');
    }
  };

  const handleReadResource = (resource) => {
    setSelectedResourceContent(resource.content);
    setShowResourceContent(true);
  };

  const handleLeaveGroup = async (groupId) => {
    try {
      const updatedGroup = await communityService.leaveGroup(groupId);
      setGroups(prevGroups => {
        const newGroups = prevGroups.map(group => 
          group._id === groupId 
            ? { ...group, isJoined: false, memberCount: Math.max(0, (group.memberCount || 0) - 1) }
            : group
        );
        // Ensure all groups still have _id
        return newGroups.filter(group => group && group._id);
      });
      Alert.alert('Success', 'You have left the group.');
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to leave group');
    }
  };



  const renderEvent = ({ item }) => (
    <View style={styles.eventCard}>
      {(() => {
        const header = getEventHeaderImage(item);
        if (header) {
          return <Image source={header} style={styles.eventImage} />;
        }
        if (item.imageLocal) {
          return <Image source={item.imageLocal} style={styles.eventImage} />;
        }
        if (item.image) {
          return <Image source={{ uri: item.image }} style={styles.eventImage} />;
        }
        return null;
      })()}
      <View style={styles.eventContent}>
        <View style={styles.eventHeader}>
          <Text style={styles.eventTitle} numberOfLines={2}>{item.title}</Text>
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        </View>
        
        <Text style={styles.eventDescription} numberOfLines={4}>{item.description}</Text>
        
        <View style={styles.eventDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.detailText}>{item.formattedDate || (item.date ? new Date(item.date).toLocaleDateString() : 'TBD')}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.detailText}>{item.time || 'TBD'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="location-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.detailText} numberOfLines={1}>{item.location}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="people-outline" size={16} color={Colors.textSecondary} />
            <Text style={styles.detailText}>
              {item.attendeeCount || 0}/{item.maxAttendees || '∞'} attending
            </Text>
          </View>
          {item.organizer && (
            <View style={styles.detailRow}>
              <Ionicons name="person-outline" size={16} color={Colors.textSecondary} />
              <Text style={styles.detailText}>by {item.organizer.name || 'Unknown'}</Text>
            </View>
          )}
        </View>
        
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <TouchableOpacity
            style={[styles.joinEventButton, item.isJoined && styles.leaveEventButton]}
            onPress={() => item.isJoined ? handleLeaveEvent(item._id) : handleJoinEvent(item._id)}
          >
            <Text style={styles.joinEventButtonText}>
              {item.isJoined ? '✅ Joined' : 'Join Event'}
            </Text>
          </TouchableOpacity>
          <Text style={[styles.detailText, { marginLeft: 12 }]}>
            {(item.attendeeCount || 0)}/{item.maxAttendees || '∞'} attending
          </Text>
        </View>
      </View>
    </View>
  );

  const renderResource = ({ item }) => (
    <View style={styles.resourceCard}>
      {!!item.headerImageLocal && (
        <Image
          source={item.headerImageLocal}
          style={styles.resourceHeaderImage}
        />
      )}
      {!item.headerImageLocal && (
        <Image source={{ uri: item.image || 'https://via.placeholder.com/100x100' }} style={styles.resourceImage} />
      )}
      <View style={styles.resourceContent}>
        <View style={styles.resourceHeader}>
          <Text style={styles.resourceName} numberOfLines={1}>{item.name}</Text>
        </View>
        <Text style={styles.resourceDescription} numberOfLines={2}>{item.description}</Text>
        <View style={styles.resourceStats}>
          <View style={styles.resourceInfo}>
            <Text style={styles.resourceCategory}>{item.category}</Text>
          </View>
          <TouchableOpacity
            style={styles.readButton}
            onPress={() => handleReadResource(item)}
          >
            <Text style={styles.readButtonText}>
              Read
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons 
        name={activeTab === 'events' ? 'calendar-outline' : 'people-outline'} 
        size={64} 
        color={Colors.textSecondary} 
      />
      <Text style={styles.emptyStateTitle}>
        No {activeTab === 'events' ? 'Events' : 'Community Info'} Yet
      </Text>
      <Text style={styles.emptyStateText}>
        {activeTab === 'events' 
          ? 'No events available at the moment.'
          : 'Community information will be available here!'
        }
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Loading community...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Community</Text>
        <Text style={styles.headerSubtitle}>Connect with your local community</Text>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'events' && styles.activeTab]}
          onPress={() => setActiveTab('events')}
        >
          <Ionicons 
            name="calendar-outline" 
            size={20} 
            color={activeTab === 'events' ? Colors.white : Colors.primary} 
          />
          <Text style={[styles.tabText, activeTab === 'events' && styles.activeTabText]}>
            Events ({events.length})
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.tab, activeTab === 'groups' && styles.activeTab]}
          onPress={() => setActiveTab('groups')}
        >
          <Ionicons 
            name="people-outline" 
            size={20} 
            color={activeTab === 'groups' ? Colors.white : Colors.primary} 
          />
                  <Text style={[styles.tabText, activeTab === 'groups' && styles.activeTabText]}>
          Community Info ({resources.length})
        </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {activeTab === 'events' ? (
        <ScrollView
          contentContainerStyle={events.length === 0 ? styles.emptyList : styles.eventsList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {events.length === 0 ? (
            renderEmptyState()
          ) : (
            events
              .filter(item => item && item._id) // Double-check filtering
              .map((item, index) => {
                if (!item || !item._id) {
                  console.warn('Skipping invalid event item:', item);
                  return null;
                }
                const key = `event-${item._id}-${index}`;
                console.log(`🔑 Rendering event with key: ${key}`);
                return (
                  <View key={key}>
                    {renderEvent({ item, index })}
                  </View>
                );
              })
          )}
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={resources.length === 0 ? styles.emptyList : styles.resourcesList}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
        >
          {resources.length === 0 ? (
            renderEmptyState()
          ) : (
            resources
              .filter(item => item && item._id) // Double-check filtering
              .map((item, index) => {
                if (!item || !item._id) {
                  console.warn('Skipping invalid resource item:', item);
                  return null;
                }
                const key = `resource-${item._id}-${index}`;
                console.log(`🔑 Rendering resource with key: ${key}`);
                return (
                  <View key={key}>
                    {renderResource({ item, index })}
                  </View>
                );
              })
          )}
        </ScrollView>
      )}



      {/* Resource Content Modal */}
      <Modal
        visible={showResourceContent}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Community Information</Text>
            <TouchableOpacity onPress={() => setShowResourceContent(false)}>
              <Text style={styles.closeButton}>Close</Text>
            </TouchableOpacity>
          </View>
          
          <ScrollView style={styles.modalContent}>
            {selectedResourceContent && selectedResourceContent.map((item, index) => (
              <View key={index} style={styles.contentItem}>
                <View style={styles.contentHeader}>
                  <Text style={styles.contentTitle}>{item.title}</Text>
                </View>
                <Text style={styles.contentBody}>{item.body}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.pageBackground,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.pageBackground,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: Colors.textSecondary,
  },
  header: {
    backgroundColor: Colors.primary,
    paddingVertical: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.white,
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: Colors.white,
    opacity: 0.9,
    marginBottom: 20,
  },
  createButtonsContainer: {
    flexDirection: 'row',
    gap: 15,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  createButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    marginHorizontal: 16,
    marginTop: -20,
    borderRadius: 12,
    padding: 4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  activeTab: {
    backgroundColor: Colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.primary,
  },
  activeTabText: {
    color: Colors.white,
  },
  emptyList: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  eventsList: {
    padding: 16,
    paddingBottom: 96,
  },
  resourcesList: {
    padding: 16,
    paddingBottom: 96,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateText: {
    fontSize: 16,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  createFirstButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  createFirstButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  eventCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  eventImage: {
    width: '100%',
    height: 170,   // increase/decrease vertical size here
    resizeMode: 'cover', // or 'contain'
  },
  eventContent: {
    padding: 16,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  eventTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    flex: 1,
  },
  categoryBadge: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  eventDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  eventDetails: {
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: Colors.textSecondary,
    flex: 1,
  },
  joinEventButton: {
    backgroundColor: Colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
  },
  leaveEventButton: {
    backgroundColor: Colors.gray,
  },
  joinEventButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  resourceCard: {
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
  resourceHeaderImage: {
    width: '100%',
    height: 160,
    borderRadius: 10,
    marginBottom: 10,
    resizeMode: 'cover',
    alignSelf: 'center',   // centers the image within the card
  },
  resourceImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginBottom: 12,
  },
  resourceContent: {
    flex: 1,
  },
  resourceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  resourceName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    flex: 1,
    marginRight: 8,
  },
  resourceDescription: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  resourceStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  resourceInfo: {
    flex: 1,
  },
  resourceCategory: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '500',
  },
  readButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  readButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginBottom: 20,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
  },
  refreshButton: {
    padding: 8,
  },
  // Modal styles for group content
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
  closeButton: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  contentItem: {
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
  contentTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: 8,
  },
  contentBody: {
    fontSize: 16,
    color: Colors.textSecondary,
    lineHeight: 24,
  },
  contentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  contentIllustration: {
    fontSize: 32,
    marginLeft: 12,
  },
});

export default CommunityScreen;
