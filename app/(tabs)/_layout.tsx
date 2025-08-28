import React from 'react';
import { Tabs } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LiquidTabBar from '../../src/components/LiquidTabBar';
import { useLiquidTabBar } from '../../src/hooks/useLiquidTabBar';
import { Colors } from '../../src/utils/constants';

// Tab configuration
const tabConfig = [
  {
    name: 'index',
    icon: 'home-outline',
    label: 'Home',
    focusedIcon: 'home',
  },
  {
    name: 'post',
    icon: 'add-circle-outline',
    label: 'Post',
    focusedIcon: 'add-circle',
  },
  {
    name: 'messages',
    icon: 'chatbubbles-outline',
    label: 'Messages',
    focusedIcon: 'chatbubbles',
  },
  {
    name: 'profile',
    icon: 'person-outline',
    label: 'Profile',
    focusedIcon: 'person',
  },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const { state, descriptors, navigation } = useLiquidTabBar();

  const handleActionPillPress = () => {
    // Navigate to a custom screen or perform an action
    console.log('Action pill pressed!');
    // You can navigate to any screen here
    // router.push('/custom-screen');
  };

  return (
    <View style={styles.container}>
      {/* Main content area - this will scroll behind the tab bar */}
      <View style={[styles.content, { paddingBottom: insets.bottom + 120 }]}>
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarStyle: { display: 'none' }, // Hide default tab bar
          }}
        >
          <Tabs.Screen
            name="index"
            options={{
              title: 'Home',
              tabBarLabel: 'Home',
            }}
          />
          <Tabs.Screen
            name="post"
            options={{
              title: 'Post Food',
              tabBarLabel: 'Post',
            }}
          />
          <Tabs.Screen
            name="messages"
            options={{
              title: 'Messages',
              tabBarLabel: 'Messages',
            }}
          />
          <Tabs.Screen
            name="profile"
            options={{
              title: 'Profile',
              tabBarLabel: 'Profile',
            }}
          />
        </Tabs>
      </View>

      {/* Custom Liquid Tab Bar */}
      <LiquidTabBar
        state={state}
        descriptors={descriptors}
        navigation={navigation}
        tabs={tabConfig}
        showActionPill={true}
        actionPillIcon="add"
        actionPillLabel="Post Food"
        onActionPillPress={handleActionPillPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
  },
});
