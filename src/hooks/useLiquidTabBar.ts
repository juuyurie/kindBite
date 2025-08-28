import { useNavigation, useRoute } from '@react-navigation/native';
import { useRouter, useSegments } from 'expo-router';
import { useMemo } from 'react';

export const useLiquidTabBar = () => {
  const router = useRouter();
  const segments = useSegments();
  
  // Create a mock state object that mimics React Navigation's state
  const state = useMemo(() => ({
    index: segments.length > 0 ? getTabIndex(segments[0]) : 0,
    routes: [
      { key: 'index', name: 'index' },
      { key: 'post', name: 'post' },
      { key: 'messages', name: 'messages' },
      { key: 'profile', name: 'profile' },
    ],
  }), [segments]);

  // Create descriptors object
  const descriptors = useMemo(() => ({
    'index': { options: { tabBarLabel: 'Home' } },
    'post': { options: { tabBarLabel: 'Post' } },
    'messages': { options: { tabBarLabel: 'Messages' } },
    'profile': { options: { tabBarLabel: 'Profile' } },
  }), []);

  // Create navigation object
  const navigation = useMemo(() => ({
    navigate: (routeName: string) => {
      router.push(`/(tabs)/${routeName}`);
    },
    emit: (event: any) => {
      // Handle navigation events if needed
      return { defaultPrevented: false };
    },
  }), [router]);

  return { state, descriptors, navigation };
};

// Helper function to get tab index from segment
const getTabIndex = (segment: string): number => {
  switch (segment) {
    case 'index':
      return 0;
    case 'post':
      return 1;
    case 'messages':
      return 2;
    case 'profile':
      return 3;
    default:
      return 0;
  }
};
