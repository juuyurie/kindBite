import { useNavigation, useRoute } from '@react-navigation/native';
import { useMemo } from 'react';

export const useReactNavigationTabBar = () => {
  const navigation = useNavigation();
  const route = useRoute();
  
  // Create a mock state object that mimics React Navigation's state
  const state = useMemo(() => ({
    index: getTabIndex(route.name),
    routes: [
      { key: 'Home', name: 'Home' },
      { key: 'Post', name: 'Post' },
      { key: 'Messages', name: 'Messages' },
      { key: 'Community', name: 'Community' },
      { key: 'Profile', name: 'Profile' },
    ],
  }), [route.name]);

  // Create descriptors object
  const descriptors = useMemo(() => ({
    'Home': { options: { tabBarLabel: 'Food Feed' } },
    'Post': { options: { tabBarLabel: 'Post Food' } },
    'Messages': { options: { tabBarLabel: 'Messages' } },
    'Community': { options: { tabBarLabel: 'Community' } },
    'Profile': { options: { tabBarLabel: 'Profile' } },
  }), []);

  // Create navigation object with navigate method
  const navigationObj = useMemo(() => ({
    navigate: (routeName: string) => {
      switch (routeName) {
        case 'Home':
          navigation.navigate('Home');
          break;
        case 'Post':
          navigation.navigate('Post');
          break;
        case 'Messages':
          navigation.navigate('Messages');
          break;
        case 'Community':
          navigation.navigate('Community');
          break;
        case 'Profile':
          navigation.navigate('Profile');
          break;
        default:
          navigation.navigate(routeName);
      }
    },
  }), [navigation]);

  return {
    state,
    descriptors,
    navigation: navigationObj,
  };
};

// Helper function to get tab index
function getTabIndex(routeName: string): number {
  switch (routeName) {
    case 'Home':
      return 0;
    case 'Post':
      return 1;
    case 'Messages':
      return 2;
    case 'Community':
      return 3;
    case 'Profile':
      return 4;
    default:
      return 0;
  }
}
