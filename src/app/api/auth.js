import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';

// Optional override for physical devices (example: '192.168.2.7').
// Leave empty to auto-detect from Metro dev server + emulator-safe fallbacks.
// You may also set a full URL (example: 'http://192.168.2.7:8000').
const MANUAL_API_HOST = '';
const API_PORT = 8000;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);

function normalizeHost(input) {
  if (!input) {
    return null;
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;

  try {
    const parsed = new URL(withProtocol);
    return parsed.hostname || null;
  } catch (e) {
    // If parsing fails, treat it as a raw host fallback.
    return trimmed.replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  }
}

function getDevServerHost() {
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (!scriptURL) {
    return null;
  }

  const match = scriptURL.match(/^https?:\/\/([^:/?#]+)(?::\d+)?\//i);
  return match?.[1] || null;
}

function getBaseUrls() {
  const urls = [];
  const seenHosts = new Set();

  const addHost = host => {
    if (!host || seenHosts.has(host)) {
      return;
    }
    seenHosts.add(host);
    urls.push(`http://${host}:${API_PORT}`);
  };

  const manualHost = normalizeHost(MANUAL_API_HOST);
  addHost(manualHost);

  const devHost = normalizeHost(getDevServerHost());
  if (devHost) {
    // On Android emulator, localhost in scriptURL points to the emulator itself.
    // Prefer emulator host aliases instead.
    if (!(Platform.OS === 'android' && LOCAL_HOSTNAMES.has(devHost))) {
      addHost(devHost);
    }
  }

  if (Platform.OS === 'android') {
    // Android emulator host loopback aliases:
    // - 10.0.2.2 for Android Studio emulator
    // - 10.0.3.2 for Genymotion emulator
    addHost('10.0.2.2');
    addHost('10.0.3.2');
  }

  // Works for iOS simulator and Android when adb reverse is active.
  addHost('127.0.0.1');
  addHost('localhost');

  return urls;
}

async function requestJson(path, options) {
  const baseUrls = getBaseUrls();
  let lastNetworkError = null;

  for (const baseUrl of baseUrls) {
    const url = `${baseUrl}${path}`;

    try {
      const response = await fetch(url, options);
      let data;

      try {
        data = await response.json();
      } catch (e) {
        throw new Error('Invalid response from server');
      }

      return { response, data, url };
    } catch (error) {
      lastNetworkError = error;

      // Retry on network connectivity failures with next candidate host.
      if (error?.message === 'Network request failed') {
        continue;
      }

      throw error;
    }
  }

  throw new Error(
    `Cannot reach API server. Tried: ${baseUrls.join(', ')}. ` +
      `Start backend on port ${API_PORT} and ensure it listens on 0.0.0.0, ` +
      `or set MANUAL_API_HOST in src/app/api/auth.js. ` +
      `Original error: ${lastNetworkError?.message || 'Network request failed'}`,
  );
}

export async function authLogin({ username, password }) {
  const { response, data, url } = await requestJson('/api/login', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  console.log('[authLogin] POST', url, { username });
  console.log('[authLogin] response', response.status, data);

  if (response.ok) {
    await AsyncStorage.setItem('token', data.token);
    console.log('[authLogin] token saved:', data.token);
    return data;
  } else {
    throw new Error(data.error || data.message || 'Login failed');
  }
}

export async function authRegister({ username, password }) {
  // Step 1: Register
  const { response, data, url } = await requestJson('/api/register', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  console.log('[authRegister] POST', url, { username });
  console.log('[authRegister] response', response.status, data);

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Registration failed');
  }

  // Step 2: Auto-login after successful registration
  console.log('[authRegister] auto-login after register...');

  const { response: loginResponse, data: loginData, url: loginUrl } = await requestJson('/api/login', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
  });

  console.log('[authRegister] POST', loginUrl, { username });
  console.log('[authRegister] login response', loginResponse.status, loginData);

  if (loginResponse.ok) {
    await AsyncStorage.setItem('token', loginData.token);
    console.log('[authRegister] token saved:', loginData.token);
    return loginData;
  } else {
    throw new Error(loginData.error || 'Login after register failed');
  }
}
