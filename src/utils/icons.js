// src/utils/icons.js
// Icon configuration for the app

export const TabIcons = {
  Home: {
    active: 'home',
    inactive: 'home-outline',
  },
  Post: {
    active: 'add-circle',
    inactive: 'add-circle-outline',
  },
  Messages: {
    active: 'chatbubbles',
    inactive: 'chatbubbles-outline',
  },
  Profile: {
    active: 'person',
    inactive: 'person-outline',
  },
};

// Alternative icon sets you can use:
export const AlternativeIcons = {
  // Food-themed icons
  FoodIcons: {
    Home: {
      active: 'home',
      inactive: 'home-outline',
    },
    Post: {
      active: 'add-circle',
      inactive: 'add-circle-outline',
    },
    Messages: {
      active: 'chatbubbles',
      inactive: 'chatbubbles-outline',
    },
    Profile: {
      active: 'person',
      inactive: 'person-outline',
    },
  },
  
  // Minimal icons
  MinimalIcons: {
    Home: {
      active: 'grid',
      inactive: 'grid-outline',
    },
    Post: {
      active: 'plus',
      inactive: 'add',
    },
    Messages: {
      active: 'chatbox',
      inactive: 'chatbox-outline',
    },
    Profile: {
      active: 'settings',
      inactive: 'settings-outline',
    },
  },
  
  // Rounded icons
  RoundedIcons: {
    Home: {
      active: 'home-sharp',
      inactive: 'home-outline',
    },
    Post: {
      active: 'add-sharp',
      inactive: 'add-outline',
    },
    Messages: {
      active: 'chatbubble-sharp',
      inactive: 'chatbubble-outline',
    },
    Profile: {
      active: 'person-sharp',
      inactive: 'person-outline',
    },
  },
};

// Helper function to get icon name
export const getTabIcon = (routeName, focused, iconSet = TabIcons) => {
  const icons = iconSet[routeName];
  if (!icons) return 'help-outline';
  
  return focused ? icons.active : icons.inactive;
}; 