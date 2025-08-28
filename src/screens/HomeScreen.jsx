import React, { useState, useEffect, useLayoutEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native'; // Added useNavigation
import { serviceRegistry } from '../services/serviceRegistry';
import FoodCard from '../components/FoodCard';
import CameraButton from '../components/CameraButton';
import { Colors, AppConstants, FoodCategories } from '../utils/constants';


import { Ionicons } from '@expo/vector-icons';

const HomeScreen = ({ navigation }) => {
  const navigationHook = useNavigation(); // Get navigation hook
  const insets = useSafeAreaInsets(); // Get safe area insets
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredFoods, setFilteredFoods] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' or 'my'
  const [userLocation, setUserLocation] = useState('');
  
  // Search and filter states
  const [showSearchModal, setShowSearchModal] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState('');
  const [maxDistance, setMaxDistance] = useState(50); // Default 50km
  const [sortBy, setSortBy] = useState('recent'); // 'recent', 'distance', 'expiry'

  // Debounced search to reduce excessive filtering
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300); // 300ms delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Update navigation title when user or location changes
  useLayoutEffect(() => {
    const firstName = currentUser?.firstName || 'there';
    const locationText = userLocation ? `📍 ${userLocation}` : '📍';
    const title = `Hello, ${firstName}! ${locationText}`;
    
    navigationHook.setOptions({
      title: title,
    });
  }, [navigationHook, currentUser?.firstName, userLocation]);

  // Optimize useEffect to prevent excessive re-renders
  useEffect(() => {
    let isMounted = true;
    
    const initializeScreen = async () => {
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        console.log('Service registry not ready yet, skipping user data load');
        return;
      }

      try {
        const user = serviceRegistry.getAuthService().getCurrentUser();
        if (isMounted) {
          setCurrentUser(user);
        }
        
        // Load user location only once, not on every focus
        if (isMounted && !userLocation) {
          try {
            const { locationService } = await import('../services/locationService');
            const location = await locationService.getLocation();
            if (isMounted && location && location.trim() !== '') {
              setUserLocation(location);
            }
          } catch (error) {
            console.log('Could not load user location:', error);
          }
        }
        
        // Load foods only once initially
        if (isMounted) {
          loadFoods();
        }
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };
    
    initializeScreen();
    
    return () => {
      isMounted = false;
    };
  }, []); // Empty dependency array - only run once

  // Remove useFocusEffect for location loading to prevent excessive API calls
  // Location will be loaded once on mount and cached

  const loadFoods = useCallback(async () => {
    try {
      // Check if service registry is ready before accessing services
      if (!serviceRegistry.isReady()) {
        console.log('Service registry not ready yet, skipping foods load');
        return;
      }

      setLoading(true);
      console.log('🍽️ Loading all foods...');
      
      // Load only first 20 foods initially for faster loading
      const allFoods = await serviceRegistry.getFoodService().getAllFoods();
      
      // Helper to resolve the poster/owner id robustly across backend shapes
      const resolvePostedBy = (food) => {
        const posted = food?.postedBy;
        const owner = food?.owner;
        const createdBy = food?.createdBy;
        // Support string or object shapes for various fields
        const candidates = [
          typeof posted === 'object' ? (posted?._id || posted?.id) : posted,
          typeof owner === 'object' ? (owner?._id || owner?.id) : (food?.ownerId),
          food?.userId,
          typeof createdBy === 'object' ? (createdBy?._id || createdBy?.id) : createdBy,
        ].filter(Boolean);
        return candidates.length > 0 ? String(candidates[0]) : undefined;
      };
      
      // Process foods in chunks to avoid blocking the UI
      const processedFoods = allFoods.slice(0, 20).map(food => ({
        ...food,
        _id: food._id || food.id,
        postedBy: resolvePostedBy(food)
      }));
      
      setFoods(processedFoods);
      setFilteredFoods(processedFoods);
      
      // Load remaining foods in background
      if (allFoods.length > 20) {
        setTimeout(() => {
          const remainingFoods = allFoods.slice(20).map(food => ({
            ...food,
            _id: food._id || food.id,
            postedBy: resolvePostedBy(food)
          }));
          setFoods(prev => [...prev, ...remainingFoods]);
          setFilteredFoods(prev => [...prev, ...remainingFoods]);
        }, 100);
      }
      
      console.log(`✅ Loaded ${processedFoods.length} foods initially`);
    } catch (error) {
      console.error('❌ Error loading foods:', error);
      setFoods([]);
      setFilteredFoods([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Optimize filtering with useMemo to prevent recalculation
  const filteredAndSortedFoods = useMemo(() => {
    if (!foods.length) return [];
    
    let filtered = foods.filter(food => {
      if (!food || !food._id) return false;
      
      // Search filter using debounced query
      if (debouncedSearchQuery && !food.title?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) &&
          !food.description?.toLowerCase().includes(debouncedSearchQuery.toLowerCase())) {
        return false;
      }
      
      // Category filter
      if (selectedCategory && food.category !== selectedCategory) {
        return false;
      }
      
      return true;
    });
    
    // Sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'recent':
          return new Date(b.createdAt || b.postedAt) - new Date(a.createdAt || a.postedAt);
        case 'distance':
          return 0; // Placeholder for distance sorting
        case 'expiry':
          return new Date(a.expiryDate) - new Date(b.expiryDate);
        default:
          return 0;
      }
    });
    
    // Filter by active tab
    if (activeTab === 'my' && currentUser) {
      const uid = String(currentUser._id || currentUser.id || '');
      filtered = filtered.filter(food => String(
        typeof food.postedBy === 'object' ? (food.postedBy?._id || food.postedBy?.id) : food.postedBy
      ) === uid);
    }
    
    return filtered;
  }, [foods, debouncedSearchQuery, selectedCategory, sortBy, activeTab, currentUser?._id]);

  // Update filtered foods when the memoized result changes
  useEffect(() => {
    setFilteredFoods(filteredAndSortedFoods);
  }, [filteredAndSortedFoods]);

  // Independent counts for tab badges (do not change list logic)
  const allPostsCount = useMemo(() => {
    if (!foods.length) return 0;
    return foods.filter(food => {
      if (!food || !food._id) return false;
      if (
        debouncedSearchQuery &&
        !food.title?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) &&
        !food.description?.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      ) return false;
      if (selectedCategory && food.category !== selectedCategory) return false;
      return true;
    }).length;
  }, [foods, debouncedSearchQuery, selectedCategory]);

  const myPostsCount = useMemo(() => {
    const userId = currentUser?._id || currentUser?.id;
    if (!foods.length || !userId) return 0;
    return foods.filter(food => {
      if (!food || !food._id) return false;
      if (
        debouncedSearchQuery &&
        !food.title?.toLowerCase().includes(debouncedSearchQuery.toLowerCase()) &&
        !food.description?.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
      ) return false;
      if (selectedCategory && food.category !== selectedCategory) return false;
      const postedBy = food.postedBy;
      const pid = String(typeof postedBy === 'object' ? (postedBy?._id || postedBy?.id) : postedBy);
      return pid === String(userId);
    }).length;
  }, [foods, debouncedSearchQuery, selectedCategory, currentUser?._id, currentUser?.id]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadFoods();
    setRefreshing(false);
  };

  // Optimize search handling with debouncing
  const handleSearch = useCallback((text) => {
    setSearchQuery(text);
  }, []);

  // Remove old applyFiltersAndSearch function - no longer needed

  const clearFilters = useCallback(() => {
    setSelectedCategory('');
    setMaxDistance(50);
    setSortBy('recent');
    setSearchQuery('');
  }, []);

  const switchTab = useCallback((tab) => {
    setActiveTab(tab);
  }, []);

  const handleFoodPress = (food) => {
    navigation.navigate('FoodDetail', { food });
  };

  const renderFoodItem = useCallback(({ item }) => (
    <FoodCard 
      food={item} 
      onPress={handleFoodPress}
      currentUserId={currentUser?._id}
    />
  ), [handleFoodPress, currentUser?._id]);

  const keyExtractor = useCallback((item) => item._id || item.id, []);

  const getItemLayout = useCallback((data, index) => ({
    length: 300, // Approximate height of FoodCard
    offset: 300 * index,
    index,
  }), []);

  const ListEmptyComponent = useMemo(() => (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTitle}>No food found</Text>
      <Text style={styles.emptyText}>
        {searchQuery || selectedCategory 
          ? 'Try adjusting your search or filters'
          : 'Be the first to share food in your community!'
        }
      </Text>
    </View>
  ), [searchQuery, selectedCategory]);

  // Memoize expensive calculations and prevent unnecessary re-renders
  const memoizedTabConfig = useMemo(() => [
    { name: 'all', label: 'All Posts' },
    { name: 'my', label: 'My Posts' }
  ], []);

  const memoizedSearchContainer = useMemo(() => (
    <View style={styles.searchContainer}>
      <TextInput
        style={styles.searchInput}
        placeholder="Search for food..."
        value={searchQuery}
        onChangeText={handleSearch}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <TouchableOpacity
        style={styles.filterButton}
        onPress={() => setShowSearchModal(true)}
      >
        <Text style={styles.filterButtonText}>Filters</Text>
      </TouchableOpacity>
    </View>
  ), [searchQuery, handleSearch]);


  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size={40} color={Colors.primary} />
        <Text style={styles.loadingText}>Loading food listings...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: 0 }]}>
      {/* Header Container with Column Layout - No custom header needed */}
      <View style={[styles.headerContainer, { 
        paddingTop: 0, 
        marginTop: 0,
        marginTop: -10, // Negative margin to overlap header
      }]}>

        {/* Search Bar Section */}
        {memoizedSearchContainer}
      </View>
      
      {/* Tab Interface */}
      {!loading && (
        <View style={styles.tabContainer}>
          {memoizedTabConfig.map((tab) => (
            <TouchableOpacity 
              key={tab.name}
              style={[styles.tab, activeTab === tab.name && styles.activeTab]} 
              onPress={() => switchTab(tab.name)}
            >
              <Text style={[styles.tabText, activeTab === tab.name && styles.activeTabText]}>
                {tab.label} ({tab.name === 'my' ? myPostsCount : allPostsCount})
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      
      {/* Feed Summary */}
      {!loading && (
        <View style={styles.feedSummary}>
          <Text style={styles.summaryText}>
            {activeTab === 'my' ? 'My Posts' : 'All Posts'}: {filteredFoods.length} items
          </Text>
          {(selectedCategory || maxDistance < 50 || sortBy !== 'recent') && (
            <Text style={styles.filterSummaryText}>
              Filters: {selectedCategory || 'All categories'} • Max {maxDistance}km • Sort by {sortBy}
            </Text>
          )}
          {/* Removed per request: do not show Available/Requested/Claimed counts */}
          {activeTab === 'all' && (
            <Text style={styles.summaryText}>
              Community Posts: {filteredFoods.filter(f => !currentUser || (
                f.postedBy !== currentUser.id && 
                (typeof f.postedBy !== 'object' || f.postedBy.id !== currentUser.id) &&
                f.postedBy !== currentUser.id
              )).length} | 
              My Posts: {filteredFoods.filter(f => currentUser && (
                f.postedBy === currentUser.id || 
                (typeof f.postedBy === 'object' && f.postedBy.id === currentUser.id) ||
                f.postedBy === currentUser.id
              )).length}
            </Text>
          )}
        </View>
      )}
      
      {/* Tab Separator */}
      <View style={styles.tabSeparator} />

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size={40} color={Colors.primary} />
          <Text style={styles.loadingText}>Loading food listings...</Text>
        </View>
      ) : filteredFoods.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            {searchQuery || selectedCategory || maxDistance < 50 ? 'No food items found matching your search and filters.' : 'No food items available at the moment.'}
          </Text>
          <Text style={styles.emptySubtext}>
            Try adjusting your search terms or filters.
          </Text>
          {(searchQuery || selectedCategory || maxDistance < 50) && (
            <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
              <Text style={styles.clearFiltersButtonText}>Clear All Filters</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
                  <FlatList
            data={filteredFoods}
            keyExtractor={keyExtractor}
            renderItem={renderFoodItem}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                colors={[Colors.primary]}
              />
            }
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 140 }} // Add padding for tab bar
            getItemLayout={getItemLayout}
            removeClippedSubviews={true}
            maxToRenderPerBatch={10}
          />
      )}

      {/* Search and Filter Modal */}
      <Modal
        visible={showSearchModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSearchModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Search & Filters</Text>
              <TouchableOpacity onPress={() => setShowSearchModal(false)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalBody}>
              {/* Category Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Food Category</Text>
                <View style={styles.categoryContainer}>
                  <TouchableOpacity
                    style={[styles.categoryChip, !selectedCategory && styles.categoryChipSelected]}
                    onPress={() => setSelectedCategory('')}
                  >
                    <Text style={[styles.categoryChipText, !selectedCategory && styles.categoryChipTextSelected]}>
                      All Categories
                    </Text>
                  </TouchableOpacity>
                  {FoodCategories.map((category) => (
                    <TouchableOpacity
                      key={category}
                      style={[styles.categoryChip, selectedCategory === category && styles.categoryChipSelected]}
                      onPress={() => setSelectedCategory(category)}
                    >
                      <Text style={[styles.categoryChipText, selectedCategory === category && styles.categoryChipTextSelected]}>
                        {category}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Distance Filter */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Maximum Distance: {maxDistance}km</Text>
                <View style={styles.sliderContainer}>
                  <TouchableOpacity
                    style={styles.distanceButton}
                    onPress={() => setMaxDistance(5)}
                  >
                    <Text style={styles.distanceButtonText}>5km</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.distanceButton}
                    onPress={() => setMaxDistance(10)}
                  >
                    <Text style={styles.distanceButtonText}>10km</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.distanceButton}
                    onPress={() => setMaxDistance(25)}
                  >
                    <Text style={styles.distanceButtonText}>25km</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.distanceButton}
                    onPress={() => setMaxDistance(50)}
                  >
                    <Text style={styles.distanceButtonText}>50km</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Sort Options */}
              <View style={styles.filterSection}>
                <Text style={styles.filterLabel}>Sort By</Text>
                <View style={styles.sortContainer}>
                  <TouchableOpacity
                    style={[styles.sortButton, sortBy === 'recent' && styles.sortButtonSelected]}
                    onPress={() => setSortBy('recent')}
                  >
                    <Text style={[styles.sortButtonText, sortBy === 'recent' && styles.sortButtonTextSelected]}>
                      Most Recent
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sortButton, sortBy === 'distance' && styles.sortButtonSelected]}
                    onPress={() => setSortBy('distance')}
                  >
                    <Text style={[styles.sortButtonText, sortBy === 'distance' && styles.sortButtonTextSelected]}>
                      Nearest First
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sortButton, sortBy === 'expiry' && styles.sortButtonSelected]}
                    onPress={() => setSortBy('expiry')}
                  >
                    <Text style={[styles.sortButtonText, sortBy === 'expiry' && styles.sortButtonTextSelected]}>
                      Expiring Soon
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <TouchableOpacity style={styles.clearFiltersButton} onPress={clearFilters}>
                <Text style={styles.clearFiltersButtonText}>Clear All</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.applyFiltersButton} 
                onPress={() => {
                  // applyFiltersAndSearch(); // This function is removed
                  setShowSearchModal(false);
                }}
              >
                <Text style={styles.applyFiltersButtonText}>Apply Filters</Text>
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
    backgroundColor: Colors.pageBackground, // Consistent background throughout
  },
  customHeader: {
    backgroundColor: Colors.pageBackground,
    borderBottomColor: Colors.border,
    borderBottomWidth: 1,
    paddingTop: 50, // Safe area for status bar
    paddingBottom: 12,
    paddingHorizontal: 16,
    elevation: 0,
    shadowOpacity: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
  },
  greetingText: {
    color: Colors.primary,
    fontWeight: 'bold',
    fontSize: 20,
    textAlign: 'center',
  },
  headerContainer: {
    flexDirection: 'column',
    backgroundColor: Colors.pageBackground,
    paddingHorizontal: AppConstants.UI.MARGIN,
    paddingVertical: 0, // Remove vertical padding to eliminate gap
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative', // Add relative positioning for dropdown
  },


  simpleHeader: {
    backgroundColor: Colors.pageBackground,
    paddingHorizontal: AppConstants.UI.MARGIN,
    paddingVertical: 4, // Reduced padding for tighter spacing
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    marginBottom: 0, // No margin below
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0, // No horizontal padding since parent has it
    paddingVertical: 6, // Reduced padding for tighter spacing
    marginTop: 20, // No top margin since parent handles spacing
    marginBottom: 8, // Space between search bar and debug text
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    borderWidth: 0,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING_SMALL,
    fontSize: 16,
    backgroundColor: 'transparent',
    flex: 1,
    color: Colors.text,
  },
  filterButton: {
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    backgroundColor: Colors.accent,
    marginLeft: 10,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  filterButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  cameraButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginRight: 10,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    marginHorizontal: AppConstants.UI.MARGIN,
    marginTop: 8, // Proper spacing from header container
    marginBottom: AppConstants.UI.MARGIN_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  tab: {
    flex: 1,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    paddingHorizontal: AppConstants.UI.PADDING,
    borderRadius: AppConstants.UI.BORDER_RADIUS_SMALL,
    alignItems: 'center',
    marginHorizontal: 2,
  },
  activeTab: {
    backgroundColor: Colors.glass.primary,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.primary,
  },
  activeTabText: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  tabSeparator: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: AppConstants.UI.MARGIN,
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  feedSummary: {
    backgroundColor: Colors.sectionBackground,
    padding: AppConstants.UI.PADDING_SMALL,
    marginHorizontal: AppConstants.UI.MARGIN,
    marginBottom: AppConstants.UI.MARGIN_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryText: {
    fontSize: 12,
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 2,
  },
  filterSummaryText: {
    fontSize: 12,
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: 2,
  },
  testButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  testButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.pageBackground,
  },
  loadingText: {
    marginTop: AppConstants.UI.MARGIN,
    fontSize: 16,
    color: Colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: AppConstants.UI.MARGIN_LARGE,
  },
  emptyText: {
    fontSize: 18,
    color: Colors.primary,
    textAlign: 'center',
    marginBottom: AppConstants.UI.PADDING_SMALL,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.primary,
    textAlign: 'center',
  },
  clearFiltersButton: {
    backgroundColor: Colors.accent,
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    marginTop: AppConstants.UI.MARGIN_SMALL,
    alignSelf: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  clearFiltersButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: Colors.cardBackground,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    width: '90%',
    maxHeight: '80%',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: AppConstants.UI.PADDING_SMALL,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.primary,
  },
  closeButton: {
    fontSize: 24,
    color: Colors.textSecondary,
  },
  modalBody: {
    padding: AppConstants.UI.PADDING_SMALL,
  },
  filterSection: {
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  filterLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: AppConstants.UI.MARGIN_SMALL,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: AppConstants.UI.MARGIN_SMALL,
  },
  categoryChip: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS_SMALL,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  categoryChipSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryChipText: {
    fontSize: 14,
    color: Colors.primary,
  },
  categoryChipTextSelected: {
    color: Colors.white,
  },
  sliderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: AppConstants.UI.MARGIN_SMALL,
  },
  distanceButton: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS_SMALL,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  distanceButtonText: {
    fontSize: 14,
    color: Colors.primary,
  },
  sortContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: AppConstants.UI.MARGIN_SMALL,
  },
  sortButton: {
    backgroundColor: Colors.lightGray,
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS_SMALL,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortButtonSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sortButtonText: {
    fontSize: 14,
    color: Colors.primary,
  },
  sortButtonTextSelected: {
    color: Colors.white,
  },
  applyFiltersButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: AppConstants.UI.PADDING_SMALL,
    paddingVertical: AppConstants.UI.PADDING_SMALL,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    alignSelf: 'center',
    marginTop: AppConstants.UI.MARGIN_SMALL,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  applyFiltersButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },

});

export default HomeScreen; 