// API Configuration centralized to advancedDP backend via Expo extra
import { Platform } from 'react-native';
import Constants from 'expo-constants';

const extractLanHostFromExpo = () => {
  try {
    // SDK 49+: expoConfig.hostUri
    const hostUri = Constants?.expoConfig?.hostUri
      || Constants?.manifest?.hostUri
      || Constants?.manifest2?.extra?.expoClient?.hostUri
      || Constants?.manifest?.debuggerHost
      || '';
    // hostUri examples: "192.168.1.119:8081", "192.168.1.119:19000"
    if (typeof hostUri === 'string' && hostUri.length > 0) {
      const hostPort = hostUri.split('//').pop();
      const hostOnly = hostPort.split(':')[0];
      // Basic IPv4 pattern or hostname
      if (hostOnly && /^(\d{1,3}\.){3}\d{1,3}$/.test(hostOnly)) {
        return hostOnly;
      }
    }
  } catch {}
  return null;
};

const normalizeUrlForDevice = (url) => {
  if (!url) return url;
  // Only rewrite on native (not web) and only if pointing to localhost/127
  const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
  const isLocalhost = url.includes('://localhost') || url.includes('://127.0.0.1');
  if (!isNative || !isLocalhost) return url;

  const lanHost = extractLanHostFromExpo();
  if (!lanHost) return url;

  return url
    .replace('://localhost', `://${lanHost}`)
    .replace('://127.0.0.1', `://${lanHost}`);
};

import { getCurrentNgrokApiUrl } from './ngrokConfig';

const resolveAdvancedDpUrl = () => {
  const extra = Constants?.expoConfig?.extra || Constants?.manifest?.extra || {};
  const base = (
    extra.ADVANCED_DP_URL ||
    process.env.ADVANCED_DP_URL ||
    getCurrentNgrokApiUrl() || // Use ngrok config as fallback
    'http://localhost:5001/api'
  );
  return normalizeUrlForDevice(base);
};

export const API_CONFIG = {
  getCurrentApiUrl: async () => {
    const url = resolveAdvancedDpUrl();
    console.log('✅ Using advancedDP backend URL:', url);
    return url;
  }
};

export const updateDevApiUrl = (newUrl) => {
  console.log('ℹ️ updateDevApiUrl called, but URL is controlled by Expo extra. Ignoring input:', newUrl);
};

export const getCurrentNetworkIP = async () => {
  try {
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip;
  } catch (error) {
    console.log('Could not get current network IP:', error);
    return null;
  }
};

export const testBackendConnection = async () => {
  try {
    const apiUrl = await API_CONFIG.getCurrentApiUrl();
    const rootUrl = apiUrl.replace(/\/api$/, '');
    console.log('🧪 Testing connection to:', rootUrl);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      // Prefer /health on advancedDP; accept any 2xx without parsing body
      const response = await fetch(`${rootUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });

      clearTimeout(timeoutId);

      if (response.ok) return true;

      // Fallback probe: hit a known JSON endpoint under /api without parsing body
      const fallbackResponse = await fetch(`${apiUrl}/foods`, {
        method: 'GET',
        signal: controller.signal,
        headers: { 'ngrok-skip-browser-warning': 'true' }
      });
      return fallbackResponse.ok;

    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('❌ Connection test timed out after 5 seconds');
      } else {
        console.error('❌ Connection test failed:', fetchError);
      }
      return false;
    }
  } catch (error) {
    console.error('❌ Backend connection test failed:', error);
    return false;
  }
};

export let API_BASE_URL = null;

export const initializeApiUrl = async () => {
  API_BASE_URL = await API_CONFIG.getCurrentApiUrl();
  console.log('🔌 API URL initialized:', API_BASE_URL);
  return API_BASE_URL;
};
