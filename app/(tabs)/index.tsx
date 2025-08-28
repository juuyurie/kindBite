import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Colors } from '../../src/utils/constants';

export default function HomeScreen() {
  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Welcome to KindBite</Text>
        <Text style={styles.subtitle}>Sharing is caring</Text>
      </View>
      
      {/* Sample content to demonstrate scrolling behind tab bar */}
      {Array.from({ length: 20 }).map((_, index) => (
        <View key={index} style={styles.card}>
          <Text style={styles.cardTitle}>Food Item {index + 1}</Text>
          <Text style={styles.cardDescription}>
            This is sample content to demonstrate how the content scrolls behind the liquid glass tab bar.
            The blur effect will be visible as you scroll.
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    padding: 20,
    paddingTop: 60,
    backgroundColor: Colors.container,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: Colors.gray,
    textAlign: 'center',
  },
  card: {
    backgroundColor: Colors.container,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.primary,
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: Colors.gray,
    lineHeight: 20,
  },
});
