import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, AppConstants } from '../utils/constants';

const MessageBubble = ({ message, isOwnMessage }) => {
  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <View style={[styles.container, isOwnMessage ? styles.ownMessage : styles.otherMessage]}>
      <View style={[styles.bubble, isOwnMessage ? styles.sentBubble : styles.receivedBubble]}>
        <Text style={[styles.messageText, isOwnMessage ? styles.sentText : styles.receivedText]}>
          {message.text}
        </Text>
        <Text style={[styles.timestamp, isOwnMessage ? styles.sentTimestamp : styles.receivedTimestamp]}>
          {formatTime(message.timestamp)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
    marginHorizontal: 16,
  },
  bubble: {
    maxWidth: '80%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 20,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sentBubble: {
    backgroundColor: Colors.primary,
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  receivedBubble: {
    backgroundColor: Colors.cardBackground,
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 20,
  },
  sentText: {
    color: Colors.white,
  },
  receivedText: {
    color: Colors.primary,
  },
  timestamp: {
    fontSize: 12,
    marginTop: 4,
    opacity: 0.7,
  },
  sentTimestamp: {
    color: Colors.white,
    textAlign: 'right',
  },
  receivedTimestamp: {
    color: Colors.primary,
    textAlign: 'left',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  statusIcon: {
    fontSize: 12,
    marginLeft: 4,
  },
  sentStatus: {
    color: Colors.white,
  },
  receivedStatus: {
    color: Colors.primary,
  },
});

export default MessageBubble; 