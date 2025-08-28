import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

// Import screens
import HomeScreen from '../screens/HomeScreen';
import PostFoodScreen from '../screens/PostFoodScreen';
import FoodDetailScreen from '../screens/FoodDetailScreen';
import MessagesScreen from '../screens/MessagesScreen';
import ChatScreen from '../screens/ChatScreen';
import CommunityScreen from '../screens/CommunityScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import LocationScreen from '../screens/LocationScreen';
import { Colors } from '../utils/constants';
import { getTabIcon, AlternativeIcons } from '../utils/icons';
import LiquidTabBar from '../components/LiquidTabBar';
import { useReactNavigationTabBar } from '../hooks/useReactNavigationTabBar';
import DynamicHeader from '../components/DynamicHeader';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const MainTabs = () => {
  const insets = useSafeAreaInsets();
  const { state, descriptors, navigation } = useReactNavigationTabBar();
  
  // Tab configuration for LiquidTabBar - memoized to prevent re-creation
  const tabConfig = React.useMemo(() => [
    {
      name: 'Home',
      icon: 'home-outline',
      label: 'Food Feed',
      focusedIcon: 'home',
    },
    {
      name: 'Post',
      icon: 'add-circle-outline',
      label: 'Post Food',
      focusedIcon: 'add-circle',
    },
    {
      name: 'Messages',
      icon: 'chatbubbles-outline',
      label: 'Messages',
      focusedIcon: 'chatbubbles',
    },
    {
      name: 'Community',
      icon: 'heart-outline',
      label: 'Community',
      focusedIcon: 'heart',
    },
    {
      name: 'Profile',
      icon: 'person-outline',
      label: 'Profile',
      focusedIcon: 'person',
    },
  ], []);

  // Memoize current route to prevent unnecessary header updates
  const currentRoute = React.useMemo(() => 
    navigation?.getCurrentRoute?.()?.name || 'Home', 
    [navigation]
  );
  
  // Debug: Log the current state to see what's happening
  console.log('Header Debug:', {
    currentRoute: currentRoute
  });
  
  // Debug: Log tab configuration
  console.log('Tab Config Debug:', {
    tabConfig: tabConfig,
    stateRoutes: state?.routes?.map(r => r.name) || []
  });

  return (
    <View style={{ flex: 1 }}>
      {/* Dynamic Header with user data and location */}
      <DynamicHeader routeName={currentRoute} />
      
      {/* Main content with hidden default tab bar */}
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            const iconName = getTabIcon(route.name, focused, AlternativeIcons.FoodIcons);
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarStyle: { 
            display: 'none',
            height: 0,
            opacity: 0,
            position: 'absolute',
            bottom: -1000,
          }, // Completely hide default tab bar
          headerShown: false, // Hide the tab navigator header since we have custom header
        })}
      >
        <Tab.Screen 
          name="Home" 
          component={HomeScreen}
          options={{
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons 
                name={getTabIcon('Home', focused)} 
                size={size} 
                color={color} 
              />
            ),
          }}
        />
        <Tab.Screen 
          name="Post" 
          component={PostFoodScreen}
          options={{ title: 'Post Food' }}
        />
        <Tab.Screen 
          name="Messages" 
          component={MessagesScreen}
          options={{ title: 'Messages' }}
        />
        <Tab.Screen 
          name="Community" 
          component={CommunityScreen}
          options={{ title: 'Community' }}
        />
        <Tab.Screen 
          name="Profile" 
          component={ProfileScreen}
          options={{ title: 'Profile' }}
        />
      </Tab.Navigator>
      
      {/* Custom Liquid Tab Bar */}
      <LiquidTabBar
        state={state}
        descriptors={descriptors}
        navigation={navigation}
        tabs={tabConfig}
        showActionPill={false}
      />
    </View>
  );
};

const AppNavigator = ({ servicesReady }) => {
  // Show loading screen if services aren't ready
  if (!servicesReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#f5f5f5' }}>
        <Text>Initializing services...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Signup" 
          component={SignupScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Location" 
          component={LocationScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Main" 
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="FoodDetail" 
          component={FoodDetailScreen}
          options={{ title: 'Food Details' }}
        />
        <Stack.Screen 
          name="Chat" 
          component={ChatScreen}
          options={{ headerShown: false }}
        />
        

      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  customHeader: {
    backgroundColor: '#2C6E49', // Hardcoded green for guaranteed visibility
    borderBottomColor: '#E9ECEF',
    borderBottomWidth: 2,
    paddingTop: 45, // Safe area for status bar
    paddingBottom: 10, // Bottom padding
    paddingHorizontal: 16,
    elevation: 5,
    shadowOpacity: 0.3,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    height: 60, // Slightly taller for better visibility
    justifyContent: 'center', // Center text vertically
    zIndex: 9999, // Very high z-index to ensure it's on top
    position: 'relative', // Ensure proper positioning
  },
  headerTitle: {
    color: Colors.white, // White text on accent background
    fontWeight: 'bold',
    fontSize: 20,
    textAlign: 'center',
  },
});

export default AppNavigator; 