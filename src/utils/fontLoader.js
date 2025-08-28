import * as Font from 'expo-font';

export const loadFonts = async () => {
  try {
    await Font.loadAsync({
      'KindAvenue': require('../assets/fonts/KindAvenueDemo.ttf'),
    });
  } catch (error) {
    console.warn('Font loading failed, continuing without custom fonts:', error);
    // Continue without custom fonts
  }
}; 