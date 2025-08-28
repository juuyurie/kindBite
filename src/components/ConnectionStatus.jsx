import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../utils/constants';
import { connectionManager } from '../services/connectionManager';
import { testConnection } from '../utils/apiInitializer';

const ConnectionStatus = ({ showDetails = false }) => {
  const [connectionStatus, setConnectionStatus] = useState({
    isConnected: false,
    connectionAttempts: 0,
    maxRetries: 3
  });

  useEffect(() => {
    // Get initial status
    setConnectionStatus(connectionManager.getConnectionStatus());

    // Set up connection change callback
    const handleConnectionChange = (isConnected) => {
      setConnectionStatus(connectionManager.getConnectionStatus());
    };

    connectionManager.setConnectionChangeCallback(handleConnectionChange);

    return () => {
      // Cleanup callback
      connectionManager.setConnectionChangeCallback(null);
    };
  }, []);

  const handleReconnect = async () => {
    try {
      await connectionManager.attemptReconnection();
    } catch (error) {
      console.error('Manual reconnection failed:', error);
    }
  };

  const getStatusColor = () => {
    return connectionStatus.isConnected ? Colors.success : Colors.error;
  };

  const getStatusText = () => {
    if (connectionStatus.isConnected) {
      return '🟢 Connected';
    } else if (connectionStatus.connectionAttempts > 0) {
      return `🔄 Connecting (${connectionStatus.connectionAttempts}/${connectionStatus.maxRetries})`;
    } else {
      return '🔴 Disconnected';
    }
  };

  if (!showDetails && connectionStatus.isConnected) {
    return null; // Don't show anything when connected and not showing details
  }

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: getStatusColor() }]} />
        <Text style={[styles.statusText, { color: getStatusColor() }]}>
          {getStatusText()}
        </Text>
      </View>
      
      {showDetails && (
        <View style={styles.detailsContainer}>
          <Text style={styles.detailsText}>
            Backend: {connectionStatus.isConnected ? 'Online' : 'Offline'}
          </Text>
          {!connectionStatus.isConnected && (
            <TouchableOpacity style={styles.reconnectButton} onPress={handleReconnect}>
              <Text style={styles.reconnectButtonText}>Reconnect</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    backgroundColor: Colors.container,
    borderRadius: 8,
    margin: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailsContainer: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailsText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  reconnectButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  reconnectButtonText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
});

export default ConnectionStatus;
