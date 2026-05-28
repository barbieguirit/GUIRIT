// @ts-nocheck

import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules, Platform } from 'react-native';
import { API_URL } from '@env';

// Optional override for physical devices (example: '192.168.2.7').
// Leave empty to auto-detect from Metro dev server + emulator-safe fallbacks.
// You may also set a full URL (example: 'http://192.168.2.7:8000').
// For mobile data, prefer a publicly reachable URL (example: 'https://api.example.com').
const MANUAL_API_BASE_URL = API_URL || 'http://10.93.239.99:8000';
const MANUAL_API_HOST = '';
const API_PORT = 8000;
const REQUEST_TIMEOUT_MS = 5000;
const LOCAL_HOSTNAMES = new Set(['localhost', '127.0.0.1', '::1']);
const RUNTIME_MANUAL_HOST_KEY = 'MANUAL_API_HOST_RUNTIME';

const HARD_CODED_PRODUCTS = [
  {
    id: 101,
    name: 'Classic Black Dress',
    description: 'Elegant black dress suitable for evening wear.',
    price: 129.0,
    stock: 20,
    image: 'Dress1.jpg',
    image_url: 'assets/products/Dress1.jpg',
    category: 'dress',
    tag: 'New Arrival',
    isNew: true,
  },
  {
    id: 102,
    name: 'Soft Knit Top',
    description: 'Relaxed-fit knit top with a clean silhouette.',
    price: 39.99,
    stock: 45,
    image: 'Top1.jpg',
    image_url: 'assets/products/Top1.jpg',
    category: 'top',
    tag: 'Bestseller',
  },
  {
    id: 103,
    name: 'Navy High-Waist Shorts',
    description: 'Tailored navy shorts with cuffed hem.',
    price: 44.99,
    stock: 30,
    image: 'Bottom1.jpg',
    image_url: 'assets/products/Bottom1.jpg',
    category: 'bottom',
    tag: 'Trending',
  },
  {
    id: 104,
    name: 'Burgundy Evening Gown',
    description: 'One-shoulder burgundy evening gown with drape detail.',
    price: 199.0,
    stock: 8,
    image: 'Dress2.jpg',
    image_url: 'assets/products/Dress2.jpg',
    category: 'dress',
    tag: 'Featured',
    onSale: false,
  },
  {
    id: 105,
    name: 'Minimal Blazer',
    description: 'Cropped minimal blazer with clean lines.',
    price: 139.0,
    stock: 10,
    image: 'Outerwear1.jpg',
    image_url: 'assets/products/Outerwear1.jpg',
    category: 'outerwear',
    tag: 'New',
  },
  {
    id: 106,
    name: 'Lightweight Jacket',
    description: 'Silky lightweight jacket with subtle sheen.',
    price: 109.0,
    stock: 14,
    image: 'Outerwear2.jpg',
    image_url: 'assets/products/Outerwear2.jpg',
    category: 'outerwear',
    tag: 'New Arrival',
    isNew: true,
  },
  {
    id: 107,
    name: 'Satin Wrap Shirt',
    description: 'Satin wrap-style shirt with long flared sleeves.',
    price: 79.99,
    stock: 22,
    image: 'Top2.jpg',
    image_url: 'assets/products/Top2.jpg',
    category: 'top',
    tag: 'Popular',
  },
  {
    id: 108,
    name: 'Tailored Trousers',
    description: 'Structured tailored trousers in a refined cut.',
    price: 89.0,
    stock: 18,
    image: 'Bottom2.jpg',
    image_url: 'assets/products/Bottom2.jpg',
    category: 'bottom',
    tag: 'Hot',
  },
];

export function resolveApiAssetUrl(assetPath) {
  if (!assetPath || typeof assetPath !== 'string') {
    return '';
  }

  const trimmed = assetPath.trim();
  if (!trimmed) {
    return '';
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const baseUrl = normalizeBaseUrl(MANUAL_API_BASE_URL);
  if (!baseUrl) {
    return trimmed;
  }

  const publicPath = trimmed.replace(/^public[\\/]/i, '').replace(/\\/g, '/');
  const normalizedPath = publicPath.startsWith('/') || publicPath.includes('/')
    ? publicPath
    : `/uploads/${publicPath}`;

  return `${baseUrl}${normalizedPath.startsWith('/') ? '' : '/'}${normalizedPath}`;
}

export function extractProductsList(payload) {
  const candidates = [
    payload,
    payload?.data,
    payload?.products,
    payload?.response,
    payload?.response?.data,
    payload?.response?.products,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate;
    }
  }

  for (const candidate of candidates) {
    if (!candidate || Array.isArray(candidate)) {
      continue;
    }

    if (Array.isArray(candidate.items)) return candidate.items;
    if (Array.isArray(candidate.data)) return candidate.data;
    if (Array.isArray(candidate.products)) return candidate.products;
  }

  return [];
}

function normalizeBaseUrl(input) {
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
    if (!parsed.hostname) {
      return null;
    }

    // Local Android dev endpoints do not speak HTTPS on the reversed localhost port.
    if (LOCAL_HOSTNAMES.has(parsed.hostname) && parsed.protocol === 'https:') {
      parsed.protocol = 'http:';
    }

    return parsed.origin;
  } catch (e) {
    return null;
  }
}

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

function toReadableName(value) {
  if (!value) {
    return '';
  }

  return String(value)
    .trim()
    .replace(/[._-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

function deriveRegisterNames({ firstName, lastName, username, email }) {
  const emailLocalPart = String(email || '').trim().split('@')[0] || '';
  const source = firstName || lastName || username || emailLocalPart || email || '';
  const normalizedSource = toReadableName(source) || 'Customer';
  const sourceParts = normalizedSource.split(' ').filter(Boolean);

  return {
    first_name: toReadableName(firstName) || sourceParts[0] || normalizedSource,
    last_name: toReadableName(lastName) || sourceParts.slice(1).join(' ') || sourceParts[0] || 'User',
  };
}

function getDevServerHost() {
  const scriptURL = NativeModules?.SourceCode?.scriptURL;
  if (!scriptURL) {
    return null;
  }

  const match = scriptURL.match(/^https?:\/\/([^:/?#]+)(?::\d+)?\//i);
  return match?.[1] || null;
}

function getPlatformServerHost() {
  // On some RN Android setups, ServerHost carries the machine IP used by Metro.
  const serverHost = NativeModules?.PlatformConstants?.ServerHost;
  if (!serverHost) {
    return null;
  }

  return serverHost.split(':')[0] || null;
}

function getBaseUrls() {
  const urls = [];
  const seenUrls = new Set();

  const addUrl = rawUrl => {
    if (!rawUrl) {
      return;
    }

    const normalized = rawUrl.replace(/\/+$/, '');
    if (!normalized || seenUrls.has(normalized)) {
      return;
    }

    seenUrls.add(normalized);
    urls.push(normalized);
  };

  const addHost = host => {
    if (!host) {
      return;
    }
    addUrl(`http://${host}:${API_PORT}`);
  };

  addUrl(normalizeBaseUrl(MANUAL_API_BASE_URL));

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

  const platformHost = normalizeHost(getPlatformServerHost());
  if (platformHost) {
    addHost(platformHost);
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
  // Allow a runtime override (set via AsyncStorage) so testers can point
  // the app to a different host without rebuilding the binary.
  const runtimeManual = await AsyncStorage.getItem(RUNTIME_MANUAL_HOST_KEY);
  let baseUrls = getBaseUrls();
  if (runtimeManual) {
    const runtimeNormalized = normalizeBaseUrl(runtimeManual) || runtimeManual.replace(/\/+$/g, '');
    if (runtimeNormalized) {
      baseUrls = [runtimeNormalized, ...baseUrls.filter(u => u !== runtimeNormalized)];
    }
  }
  let lastNetworkError = null;

  for (const baseUrl of baseUrls) {
    const url = `${baseUrl}${path}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      const text = await response.text();
      let data = {};

      const plainText = text
        ? text
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]*>/g, '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .trim()
        : '';

      if (text) {
        try {
          data = JSON.parse(text);
        } catch (e) {
          data = {
            error: plainText || text.replace(/\s+/g, ' ').trim(),
            message: plainText || text.replace(/\s+/g, ' ').trim(),
            raw: text,
          };
        }
      }

      return { response, data, url };
    } catch (error) {
      lastNetworkError = error;

      // Retry on network connectivity failures with next candidate host.
      if (
        error?.name === 'AbortError' ||
        error?.message === 'Network request failed' ||
        /aborted|timed out|timeout/i.test(error?.message || '')
      ) {
        continue;
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  // Provide a cleaner, actionable error message for common ngrok / tunnel issues.
  const originalErr = lastNetworkError?.message || 'Network request failed';
  let sanitizedOriginal = originalErr;

  if (/ngrok|ngrok-free|ERR_NGROK/i.test(originalErr)) {
    sanitizedOriginal = `The ngrok tunnel appears to be offline (${originalErr}).`;
  }

  throw new Error(
    `Cannot reach API server. Tried: ${baseUrls.join(', ')}. ` +
      `Start your backend on port ${API_PORT} and ensure it listens on 0.0.0.0, ` +
      `or set a manual API URL. Options:\n` +
      `  • Add an ".env" variable named API_URL (preferred) with a full URL (e.g. https://my-tunnel.ngrok.io),\n` +
      `  • Or edit MANUAL_API_BASE_URL / MANUAL_API_HOST in src/app/api/auth.ts to point to your dev host.\n` +
      `For Android USB device testing, you can run: adb reverse tcp:${API_PORT} tcp:${API_PORT}.\n` +
      `Original error: ${sanitizedOriginal}`,
  );
}

export async function requestJsonWithFallback(path, options) {
  return requestJson(path, options);
}

// Runtime helpers: allow setting a manual API host at runtime without
// rebuilding. Useful for testing release builds on devices.
export async function setRuntimeApiHost(hostOrUrl) {
  if (!hostOrUrl) {
    await AsyncStorage.removeItem(RUNTIME_MANUAL_HOST_KEY);
  } else {
    await AsyncStorage.setItem(RUNTIME_MANUAL_HOST_KEY, hostOrUrl.trim());
  }
}

export async function clearRuntimeApiHost() {
  await AsyncStorage.removeItem(RUNTIME_MANUAL_HOST_KEY);
}

export async function fetchProductsCatalog() {
  return {
    response: { ok: true, status: 200 },
    data: HARD_CODED_PRODUCTS,
    url: 'hardcoded://products',
  };
}

export async function authLogin({ username, email, password }) {
  const normalizedEmail = email || username;
  const normalizedUsername = username || normalizedEmail;

  const { response, data, url } = await requestJson('/api/login', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ student_id: normalizedEmail, username: normalizedUsername, email: normalizedEmail, password }),
  });

  console.log('[authLogin] POST', url, { username: normalizedUsername, email: normalizedEmail });
  console.log('[authLogin] response', response.status, data);

  if (response.ok) {
    await AsyncStorage.setItem('token', data.token);
    console.log('[authLogin] token saved:', data.token);
    return data;
  } else {
    throw new Error(data.error || data.message || 'Login failed');
  }
}

export async function authRegister({ username, email, password, firstName, lastName }) {
  const normalizedEmail = email || username;
  const normalizedUsername = username || normalizedEmail;
  const { first_name, last_name } = deriveRegisterNames({ firstName, lastName, username: normalizedUsername, email: normalizedEmail });

  // Step 1: Register
  const { response, data, url } = await requestJson('/api/register', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      first_name,
      last_name,
      student_id: normalizedEmail,
      username: normalizedUsername,
      email: normalizedEmail,
      password,
    }),
  });

  console.log('[authRegister] POST', url, {
    username: normalizedUsername,
    email: normalizedEmail,
    first_name,
    last_name,
  });
  console.log('[authRegister] response', response.status, data);

  if (!response.ok) {
    throw new Error(data.error || data.message || 'Registration failed');
  }

  // Step 2: Auto-login after successful registration
  console.log('[authRegister] auto-login after register...');

  try {
    const { response: loginResponse, data: loginData, url: loginUrl } = await requestJson('/api/login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ student_id: normalizedEmail, username: normalizedUsername, password }),
    });

    console.log('[authRegister] POST', loginUrl, { username: normalizedUsername });
    console.log('[authRegister] login response', loginResponse.status, loginData);

    if (loginResponse.ok) {
      await AsyncStorage.setItem('token', loginData.token);
      console.log('[authRegister] token saved:', loginData.token);
      return loginData;
    }
  } catch (loginError) {
    console.warn('[authRegister] auto-login failed, returning registration response:', loginError.message);
  }

  // Return registration response if auto-login fails
  return data;
}

export async function authSocialLogin({ idToken, email, displayName, photoURL }) {
  // Try to sync the Firebase Google sign-in to the backend, but do not block
  // the user from entering the app when the API is offline or unreachable.
  try {
    const { response, data, url } = await requestJson('/api/customer/social-login', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ idToken, email, displayName, photoURL, provider: 'google' }),
    });

    console.log('[authSocialLogin] POST', url, { email });
    console.log('[authSocialLogin] response', response.status, data);

    if (response.ok) {
      await AsyncStorage.setItem('token', data.token);
      console.log('[authSocialLogin] token saved:', data.token);
      return data;
    }

    throw new Error(data.error || data.message || 'Social login failed');
  } catch (error) {
    const message = error?.message || '';
    if (
      message.includes('Cannot reach API server') ||
      message.includes('Network request failed') ||
      /timeout|timed out|aborted/i.test(message)
    ) {
      console.warn('[authSocialLogin] backend unavailable, continuing with Firebase session only');
      return {
        token: null,
        provider: 'google',
        backendSynced: false,
        email,
        displayName,
        photoURL,
        message: 'Signed in with Google. Backend sync will retry when the API is available.',
      };
    }

    throw error;
  }
}