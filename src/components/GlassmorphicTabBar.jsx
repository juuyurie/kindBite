import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../utils/constants';

const GlassmorphicTabBar = ({ state, descriptors, navigation }) => {
  return (
    <View style={styles.container}>
      {/* Background blur effect */}
      <BlurView intensity={20} style={styles.blurContainer}>
        {/* Glassmorphic background */}
        <LinearGradient
          colors={[Colors.glass.primary, Colors.glass.secondary]}
          style={styles.glassBackground}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        
        {/* Glass border */}
        <View style={styles.glassBorder} />
        
        {/* Tab items */}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? options.title ?? route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              testID={options.tabBarTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={styles.tabItem}
            >
              {/* Tab icon with glass effect */}
              <View style={[styles.iconContainer, isFocused && styles.iconContainerFocused]}>
                <LinearGradient
                  colors={isFocused 
                    ? [Colors.gradient.accent, Colors.glass.highlight]
                    : [Colors.glass.secondary, Colors.glass.secondary]
                  }
                  style={styles.iconBackground}
                >
                  <Ionicons
                    name={getTabIcon(route.name, isFocused)}
                    size={24}
                    color={isFocused ? Colors.white : Colors.gray}
                  />
                </LinearGradient>
              </View>
              
              {/* Tab label */}
              <Text style={[styles.tabLabel, isFocused && styles.tabLabelFocused]}>
                {label}
              </Text>
              
              {/* Active indicator */}
              {isFocused && (
                <View style={styles.activeIndicator}>
                  <LinearGradient
                    colors={[Colors.primary, Colors.secondary]}
                    style={styles.indicatorGradient}
                  />
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </BlurView>
    </View>
  );
};

// Helper function to get tab icons
const getTabIcon = (routeName, isFocused) => {
  switch (routeName) {
    case 'Home':
      return isFocused ? 'home' : 'home-outline';
    case 'Post':
      return isFocused ? 'add-circle' : 'add-circle-outline';
    case 'Messages':
      return isFocused ? 'chatbubbles' : 'chatbubbles-outline';
    case 'Community':
      return isFocused ? 'people' : 'people-outline';
    case 'Profile':
      return isFocused ? 'person' : 'person-outline';
    default:
      return 'help-outline';
  }
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  blurContainer: {
    borderRadius: 25,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  glassBackground: {
    flexDirection: 'row',
    paddingVertical: 15,
    paddingHorizontal: 10,
  },
  glassBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: Colors.glass.border,
    shadowColor: Colors.glass.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    position: 'relative',
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    shadowColor: Colors.glass.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  iconContainerFocused: {
    shadowColor: Colors.primary,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  iconBackground: {
    width: '100%',
    height: '100%',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.glass.border,
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.gray,
    textAlign: 'center',
  },
  tabLabelFocused: {
    color: Colors.primary,
    fontWeight: 'bold',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: -8,
    width: 20,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  indicatorGradient: {
    width: '100%',
    height: '100%',
  },
});

export default GlassmorphicTabBar;
