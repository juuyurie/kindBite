import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LiquidGlass, { getBlurIntensity, getResponsiveValue } from '../utils/liquidGlass';
import { Colors } from '../utils/constants';

const LiquidGlassHeader = ({
  title,
  subtitle,
  leftComponent,
  rightComponent,
  variant = 'default', // 'default', 'elevated', 'subtle'
  blurIntensity = 'medium',
  style,
  children,
}) => {
  const insets = useSafeAreaInsets();

  const getVariantStyles = () => {
    switch (variant) {
      case 'elevated':
        return {
          borderBottomWidth: 1,
          borderBottomColor: LiquidGlass.border.medium,
          ...LiquidGlass.shadow.medium,
        };
      case 'subtle':
        return {
          borderBottomWidth: 0.5,
          borderBottomColor: LiquidGlass.border.light,
          ...LiquidGlass.shadow.light,
        };
      default:
        return {
          borderBottomWidth: LiquidGlass.platform[Platform.OS].borderWidth,
          borderBottomColor: LiquidGlass.border.light,
          ...LiquidGlass.shadow.light,
        };
    }
  };

  return (
    <View style={[styles.container, getVariantStyles(), style]}>
      {/* Background blur effect */}
      <BlurView
        intensity={getBlurIntensity(blurIntensity)}
        style={styles.blurContainer}
        tint="light"
      >
        {/* Gradient overlay */}
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.1)',
            'rgba(255, 255, 255, 0.05)',
            'rgba(255, 255, 255, 0.1)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradientOverlay}
        />

        {/* Header content */}
        <View style={[styles.content, { paddingTop: insets.top + LiquidGlass.spacing.md }]}>
          {/* Top row with left and right components */}
          {(leftComponent || rightComponent) && (
            <View style={styles.topRow}>
              <View style={styles.leftSection}>
                {leftComponent}
              </View>
              <View style={styles.rightSection}>
                {rightComponent}
              </View>
            </View>
          )}

          {/* Title section */}
          {(title || subtitle) && (
            <View style={styles.titleSection}>
              {title && (
                <Text style={styles.title}>{title}</Text>
              )}
              {subtitle && (
                <Text style={styles.subtitle}>{subtitle}</Text>
              )}
            </View>
          )}

          {/* Custom children */}
          {children}
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'transparent',
    zIndex: 1000,
    elevation: 1000,
  },
  blurContainer: {
    backgroundColor: LiquidGlass.overlayColor.light,
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  content: {
    paddingHorizontal: getResponsiveValue(16, 20, 24),
    paddingBottom: LiquidGlass.spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: LiquidGlass.spacing.sm,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
  },
  titleSection: {
    marginBottom: LiquidGlass.spacing.sm,
  },
  title: {
    fontSize: getResponsiveValue(24, 28, 32),
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: LiquidGlass.spacing.xs,
  },
  subtitle: {
    fontSize: getResponsiveValue(14, 16, 18),
    color: Colors.gray,
    lineHeight: getResponsiveValue(20, 22, 24),
  },
});

export default LiquidGlassHeader;
