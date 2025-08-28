import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { serviceRegistry } from '../services/serviceRegistry';
import { Colors, Fonts, AppConstants } from '../utils/constants';

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    // Check if service registry is ready
    if (!serviceRegistry.isReady()) {
      Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
      return;
    }

    setLoading(true);
    try {
      await serviceRegistry.getAuthService().login(email, password);
      navigation.replace('Location');
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    // Check if service registry is ready
    if (!serviceRegistry.isReady()) {
      Alert.alert('Error', 'Services are not ready yet. Please wait a moment and try again.');
      return;
    }

    setLoading(true);
    try {
      await serviceRegistry.getAuthService().login('demo@kindbite.com', 'password123');
      navigation.replace('Location');
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.header}>
          <Text style={styles.title}>KindBite</Text>
          <Text style={styles.subtitle}>Sharing is caring</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            style={styles.input}
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            <Text style={styles.buttonText}>
              {loading ? 'Logging in...' : 'Login'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.demoButton, loading && styles.buttonDisabled]}
            onPress={handleDemoLogin}
            disabled={loading}
          >
            <Text style={styles.demoButtonText}>Try Demo Account</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.linkText}>Sign up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: AppConstants.UI.PADDING,
  },
  header: {
    alignItems: 'center',
    marginBottom: AppConstants.UI.MARGIN_LARGE,
  },
  title: {
    fontSize: 42,
    fontFamily: Fonts.logo,
    color: Colors.primary,
    marginBottom: AppConstants.UI.PADDING_SMALL,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    color: Colors.gray,
    textAlign: 'center',
  },
  form: {
    width: '100%',
    backgroundColor: Colors.container,
    padding: AppConstants.UI.PADDING_LARGE,
    borderRadius: AppConstants.UI.BORDER_RADIUS_LARGE,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    marginBottom: AppConstants.UI.MARGIN,
    fontSize: 16,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    alignItems: 'center',
    marginBottom: AppConstants.UI.MARGIN,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  demoButton: {
    backgroundColor: Colors.secondary,
    borderRadius: AppConstants.UI.BORDER_RADIUS,
    padding: AppConstants.UI.PADDING,
    alignItems: 'center',
    marginBottom: AppConstants.UI.MARGIN_LARGE,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  demoButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    fontSize: 16,
    color: Colors.gray,
  },
  linkText: {
    fontSize: 16,
    color: Colors.primary,
    fontWeight: 'bold',
  },
});

export default LoginScreen;