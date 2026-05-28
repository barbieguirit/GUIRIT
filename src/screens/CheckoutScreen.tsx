// @ts-nocheck

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { API_URL } from '@env';
import { requestJsonWithFallback } from '../app/api/auth';
import { removeFromCart } from '../app/reducers/cart';
import { showAuth } from '../app/reducers/ui';
import { userLogout } from '../app/reducers/auth';
import { notificationService } from '../utils/notifications';
import { wsService } from '../utils/websocket';
import getImageSource from '../utils/images';
import { ROUTES } from '../utils';

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
  sage: '#8FAF8C',
  mauve: '#C4A0A0',
};

// ── Payment methods ───────────────────────────────────────────────────────────
const PAYMENT_METHODS = [
  { id: 'gcash',    label: 'GCash',            sub: 'Redirects to GCash app',     emoji: '📱', usePaymongo: true  },
  { id: 'paymaya',  label: 'Maya',             sub: 'Redirects to Maya app',      emoji: '🟣', usePaymongo: true  },
  { id: 'grab_pay', label: 'GrabPay',          sub: 'Redirects to GrabPay app',   emoji: '🟢', usePaymongo: true  },
  { id: 'card',     label: 'Credit/Debit Card', sub: 'Visa · Mastercard (3D Secure)', emoji: '💳', usePaymongo: true  },
  { id: 'cod',      label: 'Cash on Delivery', sub: 'Pay when you receive',       emoji: '💵', usePaymongo: false },
];

const SHIPPING_FEE    = 6;
const FREE_SHIPPING_MIN = 1500;
const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0;
const ADDRESS_BOOK_KEY = 'checkout_saved_addresses';
const SELECTED_ADDRESS_KEY = 'checkout_selected_address';
const CUSTOMER_PROFILE_KEY = 'checkout_customer_profile';

const createAddressId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeAddressText = value => String(value || '').trim().replace(/\s+/g, ' ');

const normalizeAddressLabel = value => String(value || '').trim().replace(/\s+/g, ' ');

const buildAddressLabel = (address, index) => {
  const firstLine = normalizeAddressText(address).split(/\s*[,\n]\s*/).filter(Boolean)[0] || '';
  if (firstLine) {
    return firstLine.slice(0, 28);
  }
  return `Address ${index + 1}`;
};

const normalizeSavedAddress = (entry, index = 0) => {
  if (!entry || typeof entry !== 'object') {
    return null;
  }

  const address = normalizeAddressText(entry.address ?? entry.line1 ?? entry.value ?? '');
  if (!address) {
    return null;
  }

  const label = normalizeAddressLabel(entry.label ?? entry.name ?? entry.nickname ?? '');
  const firstName = String(entry.firstName ?? entry.name ?? entry.first ?? '').trim();
  const lastName = String(entry.lastName ?? entry.surname ?? entry.last ?? '').trim();
  const email = String(entry.email ?? '').trim();
  const phone = String(entry.phone ?? '').trim();

  return {
    id: String(entry.id ?? createAddressId()),
    label: label || buildAddressLabel(address, index),
    address,
    firstName,
    lastName,
    email,
    phone,
    createdAt: Number(entry.createdAt) || Date.now(),
  };
};

const normalizeCustomerProfile = profile => {
  if (!profile || typeof profile !== 'object') {
    return null;
  }

  const firstName = String(profile.firstName ?? '').trim();
  const lastName = String(profile.lastName ?? '').trim();
  const email = String(profile.email ?? '').trim();
  const phone = String(profile.phone ?? '').trim();
  const addressLabel = String(profile.addressLabel ?? '').trim();
  const address = String(profile.address ?? '').trim();
  const notes = String(profile.notes ?? '').trim();

  if (!firstName && !lastName && !email && !phone && !addressLabel && !address && !notes) {
    return null;
  }

  return {
    firstName,
    lastName,
    email,
    phone,
    addressLabel,
    address,
    notes,
  };
};

const formatMoney = value => {
  const num = Number(value) || 0;
  return `₱${num.toLocaleString()}`;
};

const BACKEND_BASE_URL = API_URL || 'http://10.93.239.99:8000';

const getPaymentErrorMessage = (fallback, details) => {
  if (typeof details === 'string' && details.trim()) {
    const detailText = details.trim();
    if (!/<(html|!doctype|body|head|title|div|form)\b/i.test(detailText)) {
      console.warn('[CheckoutScreen] Payment error details:', detailText);
    }
  }

  return fallback;
};

const toBase64 = value => {
  if (typeof globalThis.btoa === 'function') {
    return globalThis.btoa(value);
  }

  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let output = '';
  let index = 0;

  while (index < value.length) {
    const char1 = value.charCodeAt(index++) & 0xff;
    const char2 = index < value.length ? value.charCodeAt(index++) & 0xff : Number.NaN;
    const char3 = index < value.length ? value.charCodeAt(index++) & 0xff : Number.NaN;

    const enc1 = char1 >> 2;
    const enc2 = ((char1 & 3) << 4) | (Number.isNaN(char2) ? 0 : char2 >> 4);
    let enc3 = Number.isNaN(char2) ? 64 : (((char2 & 15) << 2) | (Number.isNaN(char3) ? 0 : char3 >> 6));
    let enc4 = Number.isNaN(char3) ? 64 : (char3 & 63);

    if (Number.isNaN(char2)) {
      enc3 = 64;
      enc4 = 64;
    } else if (Number.isNaN(char3)) {
      enc4 = 64;
    }

    output +=
      alphabet.charAt(enc1) +
      alphabet.charAt(enc2) +
      (enc3 === 64 ? '=' : alphabet.charAt(enc3)) +
      (enc4 === 64 ? '=' : alphabet.charAt(enc4));
  }

  return output;
};

const toPaymongoPhone = value => {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }

  if (digits.startsWith('63')) {
    return digits;
  }

  if (digits.startsWith('0')) {
    return `63${digits.slice(1)}`;
  }

  return `63${digits}`;
};

const isPrivateHostname = host => {
  if (!host) return false;
  if (/^localhost$|^127\.|^0:0:0:0:0:0:0:1$|^::1$/i.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(host)) return true;
  return false;
};

const showConfirm = (title, message) =>
  new Promise(resolve =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Proceed', onPress: () => resolve(true) },
      ],
      { cancelable: true },
    ),
  );

export default function CheckoutScreen() {
  const navigation = useNavigation();
  const route      = useRoute();
  const dispatch   = useDispatch();
  const authData   = useSelector(state => state.auth?.data ?? null);
  const cartItems  = useSelector(state => state.cart?.items ?? []);
  const authFirstName = authData?.user?.firstName ?? authData?.firstName ?? '';
  const authLastName = authData?.user?.lastName ?? authData?.lastName ?? '';
  const authEmail = authData?.user?.email ?? authData?.email ?? '';

  const selectedItems  = useMemo(() => {
    const routeItems = route.params?.items ?? [];
    return routeItems.length ? routeItems : cartItems;
  }, [route.params?.items, cartItems]);
  const addressScopeKey = authData?.user?.id ?? authData?.user?.email ?? authData?.email ?? 'guest';
  const savedAddressesKey = `${ADDRESS_BOOK_KEY}:${addressScopeKey}`;
  const selectedAddressKey = `${SELECTED_ADDRESS_KEY}:${addressScopeKey}`;
  const customerProfileKey = `${CUSTOMER_PROFILE_KEY}:${addressScopeKey}`;

  const [checkingOut,   setCheckingOut]   = useState(false);
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0]?.id ?? 'gcash');
  const [firstName,     setFirstName]     = useState(authFirstName);
  const [lastName,      setLastName]      = useState(authLastName);
  const [email,         setEmail]         = useState(authEmail);
  const [phone,         setPhone]         = useState('');
  const [addressLabel,  setAddressLabel]  = useState('');
  const [address,       setAddress]       = useState('');
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [isCreatingAddress, setIsCreatingAddress] = useState(false);
  const [notes,         setNotes]         = useState('');
  const [profileHydrated, setProfileHydrated] = useState(false);

  const selectedSavedAddress = useMemo(
    () => savedAddresses.find(item => item.id === selectedAddressId) ?? null,
    [savedAddresses, selectedAddressId],
  );

  const savedAddressContact = useMemo(() => {
    const fullName = `${firstName.trim()} ${lastName.trim()}`.trim();
    const phoneNumber = phone.trim();

    if (!fullName && !phoneNumber) {
      return '';
    }

    return [fullName, phoneNumber].filter(Boolean).join(' · ');
  }, [firstName, lastName, phone]);

  useEffect(() => {
    let active = true;

    setSavedAddresses([]);
    setSelectedAddressId('');
    setAddressLabel('');
    setAddress('');
    setIsCreatingAddress(false);
    setProfileHydrated(false);

    const hydrateCheckoutState = async () => {
      try {
        const [savedRaw, selectedRaw, profileRaw] = await Promise.all([
          AsyncStorage.getItem(savedAddressesKey),
          AsyncStorage.getItem(selectedAddressKey),
          AsyncStorage.getItem(customerProfileKey),
        ]);

        if (!active) {
          return;
        }

        const storedProfile = profileRaw ? normalizeCustomerProfile(JSON.parse(profileRaw)) : null;
        const nextFirstName = storedProfile?.firstName || authFirstName;
        const nextLastName = storedProfile?.lastName || authLastName;
        const nextEmail = storedProfile?.email || authEmail;

        setFirstName(nextFirstName);
        setLastName(nextLastName);
        setEmail(nextEmail);
        setPhone(storedProfile?.phone || '');
        setAddressLabel(storedProfile?.addressLabel || '');
        setAddress(storedProfile?.address || '');
        setNotes(storedProfile?.notes || '');

        const rawAddresses = savedRaw ? JSON.parse(savedRaw) : [];
        const nextAddresses = Array.isArray(rawAddresses)
          ? rawAddresses.map((entry, index) => normalizeSavedAddress(entry, index)).filter(Boolean)
          : [];
        const storedSelectedId = String(selectedRaw || '').trim();
        const nextSelected = nextAddresses.find(item => item.id === storedSelectedId) ?? nextAddresses[0] ?? null;

        setSavedAddresses(nextAddresses);

        if (nextSelected) {
          setSelectedAddressId(nextSelected.id);
          setAddressLabel(nextSelected.label);
          setAddress(nextSelected.address);
          setIsCreatingAddress(false);

          // populate contact fields from the saved address if present
          setFirstName(nextSelected.firstName || nextFirstName);
          setLastName(nextSelected.lastName || nextLastName);
          setEmail(nextSelected.email || nextEmail);
          setPhone(nextSelected.phone || (storedProfile?.phone || ''));

          if (!storedSelectedId || storedSelectedId !== nextSelected.id) {
            await AsyncStorage.setItem(selectedAddressKey, nextSelected.id);
          }
        } else {
          setIsCreatingAddress(true);
        }

        setProfileHydrated(true);
      } catch (err) {
        console.warn('[CheckoutScreen] Failed to load saved checkout state:', err?.message || err);
        setProfileHydrated(true);
      }
    };

    hydrateCheckoutState();

    return () => {
      active = false;
    };
  }, [savedAddressesKey, selectedAddressKey, customerProfileKey, authFirstName, authLastName, authEmail]);

  useEffect(() => {
    if (!profileHydrated) {
      return;
    }

    const nextProfile = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      addressLabel: addressLabel.trim(),
      address: address.trim(),
      notes: notes.trim(),
    };

    AsyncStorage.setItem(customerProfileKey, JSON.stringify(nextProfile)).catch(err => {
      console.warn('[CheckoutScreen] Failed to save checkout profile:', err?.message || err);
    });
  }, [profileHydrated, customerProfileKey, firstName, lastName, email, phone, addressLabel, address, notes]);

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + (Number(item.price) || 0) * (item.qty ?? 1), 0),
    [selectedItems],
  );

  const shipping = subtotal >= FREE_SHIPPING_MIN || !selectedItems.length ? 0 : SHIPPING_FEE;
  const total    = Number(route.params?.total ?? subtotal + shipping);
  const payment  = PAYMENT_METHODS.find(m => m.id === paymentMethod);

  const go = (routeName, params) => {
    try { navigation.navigate(routeName, params); } catch {
      try { navigation.navigate(routeName); } catch {
        // ignore navigation failures
      }
    }
  };

  // ── Validate shipping fields ───────────────────────────────────────────────
  const validateFields = () => {
    if (!selectedItems.length) {
      Alert.alert('No items', 'Go back and select products to checkout.');
      return false;
    }
    if (!firstName || !lastName || !email || !phone || !address) {
      Alert.alert('Missing details', 'Please complete all required shipping fields.');
      return false;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return false;
    }
    if (!/^09\d{9}$/.test(phone)) {
      Alert.alert('Invalid phone', 'Please enter a valid PH number (e.g. 09171234567).');
      return false;
    }
    return true;
  };

  // ── Get auth token ─────────────────────────────────────────────────────────
  const getToken = async () => {
    return (
      authData?.token ??
      authData?.access_token ??
      authData?.jwt ??
      (await AsyncStorage.getItem('token')) ??
      null
    );
  };

  const selectSavedAddress = async nextAddress => {
    if (!nextAddress) {
      return;
    }

    setSelectedAddressId(nextAddress.id);
    setAddressLabel(nextAddress.label ?? '');
    setAddress(nextAddress.address ?? '');
    setFirstName(nextAddress.firstName ?? firstName);
    setLastName(nextAddress.lastName ?? lastName);
    setPhone(nextAddress.phone ?? phone);
    setEmail(nextAddress.email ?? email);
    setIsCreatingAddress(false);

    try {
      await AsyncStorage.setItem(selectedAddressKey, nextAddress.id);
    } catch (err) {
      console.warn('[CheckoutScreen] Failed to persist selected address:', err?.message || err);
    }
  };

  const editSavedAddress = nextAddress => {
    if (!nextAddress) {
      return;
    }

    setSelectedAddressId(nextAddress.id);
    setAddressLabel(nextAddress.label ?? '');
    setAddress(nextAddress.address ?? '');
    setFirstName(nextAddress.firstName ?? firstName);
    setLastName(nextAddress.lastName ?? lastName);
    setPhone(nextAddress.phone ?? phone);
    setEmail(nextAddress.email ?? email);
    setIsCreatingAddress(true);
  };

  const startNewAddress = async () => {
    setSelectedAddressId('');
    setIsCreatingAddress(true);

    try {
      await AsyncStorage.removeItem(selectedAddressKey);
    } catch (err) {
      console.warn('[CheckoutScreen] Failed to clear selected address:', err?.message || err);
    }
  };

  const saveCurrentAddress = async () => {
    const nextAddress = normalizeAddressText(address);
    if (!nextAddress) {
      Alert.alert('Missing address', 'Please enter a delivery address before saving it.');
      return;
    }

    const nextLabel = normalizeAddressLabel(addressLabel) || buildAddressLabel(nextAddress, savedAddresses.length);
    const existingIndex = savedAddresses.findIndex(item => (
      item.id === selectedAddressId || (
        item.address.toLowerCase() === nextAddress.toLowerCase() &&
        item.label.toLowerCase() === nextLabel.toLowerCase()
      )
    ));

    const nextEntry = {
      id: existingIndex >= 0 ? savedAddresses[existingIndex].id : createAddressId(),
      label: nextLabel,
      address: nextAddress,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      createdAt: existingIndex >= 0 ? savedAddresses[existingIndex].createdAt : Date.now(),
    };

    const nextAddresses = existingIndex >= 0
      ? savedAddresses.map((item, index) => (index === existingIndex ? nextEntry : item))
      : [...savedAddresses, nextEntry];

    setSavedAddresses(nextAddresses);
    await AsyncStorage.setItem(savedAddressesKey, JSON.stringify(nextAddresses));
    await AsyncStorage.setItem(selectedAddressKey, nextEntry.id);

    setSelectedAddressId(nextEntry.id);
    setAddressLabel(nextEntry.label);
    setAddress(nextEntry.address);
    setIsCreatingAddress(false);

    Alert.alert('Saved', 'This address is ready for your next order.');
  };

  const deleteSavedAddress = async id => {
    const target = savedAddresses.find(item => item.id === id);
    if (!target) {
      return;
    }

    Alert.alert('Remove address', `Delete ${target.label}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const nextAddresses = savedAddresses.filter(item => item.id !== id);
          setSavedAddresses(nextAddresses);

          try {
            await AsyncStorage.setItem(savedAddressesKey, JSON.stringify(nextAddresses));

            if (selectedAddressId === id) {
              await AsyncStorage.removeItem(selectedAddressKey);

              if (nextAddresses.length) {
                const nextSelected = nextAddresses[0];
                setSelectedAddressId(nextSelected.id);
                setAddressLabel(nextSelected.label);
                setAddress(nextSelected.address);
                setIsCreatingAddress(false);
                await AsyncStorage.setItem(selectedAddressKey, nextSelected.id);
              } else {
                setSelectedAddressId('');
                setAddressLabel('');
                setAddress('');
                setIsCreatingAddress(true);
              }
            }
          } catch (err) {
            console.warn('[CheckoutScreen] Failed to delete saved address:', err?.message || err);
          }
        },
      },
    ]);
  };

  // =========================================================================
  // PAYMONGO FLOW
  // Step 1 → Ask Symfony backend to create Payment Intent (uses secret key)
  // Step 2 → Create Payment Method directly on PayMongo (uses public key)
  // Step 3 → Attach Payment Method to Intent (uses public key)
  // Step 4 → Open redirect URL in phone browser
  // =========================================================================
  const handlePaymongo = async (token) => {
    try {
      // Warn if backend return URL is a private LAN address (payment provider can't reach it)
      const backendReturnBasePreview = BACKEND_BASE_URL.replace(/\/+$/, '');
      try {
        const parsedHost = new URL(backendReturnBasePreview).hostname;
        if (isPrivateHostname(parsedHost)) {
          const proceed = await showConfirm(
            'Local backend detected',
            `Your return URL (${parsedHost}) looks like a local/private IP. Payment providers cannot redirect to private addresses.\n\nOptions:\n• Run ngrok and set API_URL to the public URL\n• Or proceed and open the payment link manually after it opens (you may not get automatic confirmation).\n\nProceed anyway?`,
          );
          if (!proceed) return false;
        }
      } catch {
        // ignore URL parse errors and continue
      }

      // ── Step 1: Create Payment Intent via your Symfony backend ────────────
      // Your backend uses the SECRET KEY — never put it in the app
      const { response: intentRes, data: intentData } = await requestJsonWithFallback('/api/payment/paymongo/intent', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount:      total,          // in PHP pesos — backend converts to centavos
          description: `VeraBelle Order — ${firstName} ${lastName}`,
          payment_id:  null,
        }),
      });

      if (intentData.error || !intentRes.ok) {
        Alert.alert(
          'Payment Error',
          getPaymentErrorMessage('Could not start payment. Please try again.', intentData.error || intentData),
        );
        return false;
      }

      const { client_key, payment_intent_id, public_key } = intentData;

      // ── Step 2: Create Payment Method directly on PayMongo ────────────────
      // Uses PUBLIC KEY — safe to use in the app
      const methodRes = await fetch('https://api.paymongo.com/v1/payment_methods', {
        method:  'POST',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': 'Basic ' + toBase64(`${public_key}:`),
        },
        body: JSON.stringify({
          data: {
            attributes: {
              type: paymentMethod,   // gcash, paymaya, grab_pay, card
              billing: {
                name:  `${firstName} ${lastName}`.trim(),
                email: email,
                phone: toPaymongoPhone(phone),
                address: {
                  line1: address,
                  line2: '',
                  city: '',
                  state: '',
                  postal_code: '',
                  country: 'PH',
                },
              },
            },
          },
        }),
      });

      const methodData = await methodRes.json();
      console.info('[CheckoutScreen] paymongo payment_method response:', methodData);

      if (methodData.errors) {
        Alert.alert(
          'Payment Error',
          getPaymentErrorMessage('Invalid payment details. Please try another payment method.', methodData.errors),
        );
        return false;
      }

      const paymentMethodId = methodData.data.id;

      // ── Step 3: Attach Payment Method to Intent ───────────────────────────
      // Return URL — PayMongo sends customer here after paying
      // Use a deep link so the app can catch it, or a web URL
      const backendReturnBase = BACKEND_BASE_URL.replace(/\/+$/, '');
      const returnUrl = `${backendReturnBase}/payment/paymongo/return?payment_intent_id=${payment_intent_id}`;

      const attachRes = await fetch(
        `https://api.paymongo.com/v1/payment_intents/${payment_intent_id}/attach`,
        {
          method:  'POST',
          headers: {
            'Content-Type':  'application/json',
            'Authorization': 'Basic ' + toBase64(`${public_key}:`),
          },
          body: JSON.stringify({
            data: {
              attributes: {
                payment_method: paymentMethodId,
                client_key:     client_key,
                return_url:     returnUrl,
              },
            },
          }),
        },
      );

      const attachData = await attachRes.json();
      console.info('[CheckoutScreen] paymongo attach response:', attachData);

      if (attachData.errors) {
        Alert.alert(
          'Payment Error',
          getPaymentErrorMessage('Could not start the payment securely. Please try again.', attachData.errors),
        );
        return false;
      }

      const status      = attachData.data.attributes.status;
      const nextAction  = attachData.data.attributes.next_action;

      // ── Step 4: Handle the result ─────────────────────────────────────────
      if (status === 'awaiting_next_action' && nextAction?.redirect?.url) {
        // Open GCash / Maya / GrabPay / 3DS page in phone browser
        const redirectUrl = nextAction.redirect.url;
        console.info('[CheckoutScreen] paymongo redirect url:', redirectUrl);
        try {
          await Linking.openURL(redirectUrl);
          // App goes to background while user pays in browser
          // When they return, show a confirmation alert
          Alert.alert(
            'Payment Initiated 🎉',
            `Complete your ${payment?.label} payment in the browser. Your order will be confirmed once payment is verified.`,
            [{ text: 'OK', onPress: () => null }],
          );
          return true; // Let order submission continue
        } catch (err) {
          console.warn('[CheckoutScreen] Failed to open payment redirect:', err?.message || err);
          Alert.alert('Cannot Open Browser', 'Please open this link manually:\n\n' + redirectUrl);
          return false;
        }

      } else if (status === 'succeeded') {
        // Instant success
        return true;

      } else {
        Alert.alert('Payment Incomplete', `Status: ${status}. Please try again or use a different method.`);
        return false;
      }

    } catch (err) {
      Alert.alert('Payment Error', getPaymentErrorMessage('Network error during payment. Please try again.', err?.message));
      return false;
    }
  };

  // =========================================================================
  // MAIN SUBMIT HANDLER
  // =========================================================================
  const handleSubmit = async () => {
    if (checkingOut) return;
    if (!validateFields()) return;

    setCheckingOut(true);

    try {
      const token = await getToken();

      if (!token) {
        Alert.alert('Sign in required', 'Please log in to complete checkout.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Sign in', onPress: () => dispatch(showAuth(true)) },
        ]);
        return;
      }

      if (selectedAddressId) {
        await AsyncStorage.setItem(selectedAddressKey, selectedAddressId);
      }

      // ── If PayMongo method selected, run PayMongo flow first ──────────────
      if (payment?.usePaymongo) {
        const paymongoOk = await handlePaymongo(token);
        if (!paymongoOk) return; // Stop if PayMongo failed
      }

      // ── Submit order to your Symfony backend ──────────────────────────────
      const orderItems = selectedItems.map(item => ({
        productId: item.productId ?? item.id ?? null,
        name:      item.name ?? 'Item',
        price:     Number(item.price) || 0,
        qty:       item.qty ?? 1,
        size:      item.size ?? null,
        color:     item.color ?? null,
        image:     item.image ?? null,
      }));

      const totalLocal = subtotal + shipping;
      const itemCount  = orderItems.reduce((sum, item) => sum + (item.qty || 0), 0);

      const { response, data } = await requestJsonWithFallback('/api/mobile/orders', {
        method: 'POST',
        headers: {
          Accept:          'application/json',
          'Content-Type':  'application/json',
          Authorization:   `Bearer ${token}`,
        },
        body: JSON.stringify({
          items:         orderItems,
          paymentMethod,
          payment_method: paymentMethod,
          subtotal,
          shipping,
          total:         totalLocal,
          customer: {
            firstName,
            lastName,
            email,
            phone,
            addressLabel,
            address,
            notes,
          },
        }),
      });

      // Handle expired token
      const expiredJwt =
        response.status === 401 ||
        /expired jwt token|token expired|jwt expired|token is invalid|unauthorized/i.test(
          `${data?.message || data?.error || data?.raw || ''}`,
        );

      if (expiredJwt) {
        await AsyncStorage.removeItem('token');
        dispatch(userLogout());
        dispatch(showAuth(true));
        Alert.alert('Session expired', 'Please sign in again to continue.');
        return;
      }

      if (!response.ok) {
        const msg =
          data?.message ||
          data?.error ||
          (typeof data?.raw === 'string' ? data.raw.slice(0, 240) : null) ||
          `Server error (${response.status})`;
        Alert.alert('Checkout failed', msg);
        return;
      }

      // ── Order placed successfully ─────────────────────────────────────────
      const orderId     = data.id || `ORD-${Date.now().toString().slice(-6)}`;
      const latestOrder = {
        id:            orderId,
        date:          new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
        items:         orderItems,
        itemCount,
        total:         data.total ?? totalLocal,
        status:        data.status || 'Preparing',
        tone:          data.tone   || 'preparing',
        eta:           data.eta    || 'Estimated delivery in 3–5 business days',
        preview:       orderItems.map(i => i.name).filter(Boolean).slice(0, 3).join(', '),
        paymentMethod: payment?.label ?? paymentMethod,
      };

      await AsyncStorage.setItem('latest_orders', JSON.stringify([latestOrder]));
      selectedItems.forEach(item => dispatch(removeFromCart(item.cartItemId)));

      // Notify locally and via websocket about the new order
      try {
        // Local in-app notification and OS notification
        const notifPayload = {
          id: `order-${orderId}-${Date.now()}`,
          emoji: '📦',
          title: `Order ${orderId}`,
          body: `Your order ${orderId} was placed successfully.`,
          text: `Order ${orderId} placed`,
          time: 'Just now',
          unread: true,
          data: { orderId, total: data.total ?? totalLocal },
        };

        // Emit in-app listeners
        notificationService.emitNotification(notifPayload);

        // Show a local OS notification as well
        notificationService.showLocalNotification(`Order ${orderId}`, `Your order was placed successfully.`, { orderId });

        // Notify backend/admin via websocket (if connected)
        try {
          wsService.send({ type: 'order.created', order: latestOrder });
        } catch (wsErr) {
          console.warn('[Checkout] WebSocket notify failed:', wsErr?.message || wsErr);
        }
      } catch (e) {
        console.warn('[Checkout] Notification handling failed:', e?.message || e);
      }

      go(ROUTES.ORDER_SUCCESS, {
        orderId,
        itemCount,
        total:         data.total ?? totalLocal,
        items:         orderItems,
        paymentMethod: payment?.label ?? paymentMethod,
        eta:           latestOrder.eta,
      });

    } catch (error) {
      Alert.alert('Checkout failed', error?.message || 'Network error. Check your connection.');
    } finally {
      setCheckingOut(false);
    }
  };

  // ── Render item ────────────────────────────────────────────────────────────
  const renderItem = item => {
    const lineTotal = (Number(item.price) || 0) * (item.qty ?? 1);
    return (
      <View key={String(item.cartItemId ?? item.id ?? item.name)} style={st.lineItem}>
        {item.image ? (
          <Image source={getImageSource(item.image)} style={st.thumb} resizeMode="cover" />
        ) : (
          <View style={st.thumbFallback}>
            <Text style={st.thumbFallbackTxt}>{String(item.name || 'Item').slice(0, 2).toUpperCase()}</Text>
          </View>
        )}
        <View style={st.lineBody}>
          <Text style={st.lineName} numberOfLines={2}>{item.name ?? 'Item'}</Text>
          <Text style={st.lineMeta}>Size {item.size || 'M'}{item.color ? ` · ${item.color}` : ''}</Text>
          <Text style={st.linePrice}>{formatMoney(lineTotal)}</Text>
        </View>
      </View>
    );
  };

  // ── UI ─────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      {/* Header */}
      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={st.backTxt}>←</Text>
        </TouchableOpacity>
        <Text style={st.headerTitle}>CHECKOUT</Text>
        <Text style={st.headerCount}>{selectedItems.length} item{selectedItems.length === 1 ? '' : 's'}</Text>
      </View>

      <ScrollView contentContainerStyle={st.content} showsVerticalScrollIndicator={false}>

        {/* Items */}
        <View style={st.card}>
          <Text style={st.sectionTitle}>Selected items</Text>
          {selectedItems.length ? selectedItems.map(renderItem) : <Text style={st.emptyText}>No items selected.</Text>}
        </View>

        {/* Shipping */}
        <View style={st.card}>
          <View style={st.sectionHeaderRow}>
            <Text style={st.sectionTitle}>Shipping address</Text>
            <TouchableOpacity onPress={startNewAddress} activeOpacity={0.8}>
              <Text style={st.sectionAction}>New address</Text>
            </TouchableOpacity>
          </View>

          {savedAddresses.length ? (
            <View style={st.savedBlock}>
              <Text style={st.savedHint}>Tap a saved address to reuse it.</Text>
              {savedAddresses.map(item => {
                const active = item.id === selectedAddressId;

                const itemFullName = `${(item.firstName || firstName).trim()} ${(item.lastName || lastName).trim()}`.trim();
                const itemPhone = String(item.phone || phone || '').trim();
                const itemContact = [itemFullName, itemPhone].filter(Boolean).join(' · ');

                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[st.savedCard, active && st.savedCardActive]}
                    onPress={() => selectSavedAddress(item)}
                    activeOpacity={0.85}
                  >
                    <View style={st.savedCardMain}>
                      <View style={st.savedCardHead}>
                        <Text style={[st.savedLabel, active && st.savedLabelActive]} numberOfLines={1}>
                          {item.label}
                        </Text>
                        {active ? (
                          <View style={st.savedPill}>
                            <Text style={st.savedPillTxt}>Selected</Text>
                          </View>
                        ) : null}
                      </View>
                      {itemContact ? (
                        <Text style={st.savedMeta} numberOfLines={1}>
                          {itemContact}
                        </Text>
                      ) : null}
                      <Text style={st.savedAddress} numberOfLines={2}>{item.address}</Text>
                    </View>
                    <View style={st.savedActions}>
                      <TouchableOpacity
                        style={[st.savedActionBtn, active && st.savedActionBtnActive]}
                        onPress={() => selectSavedAddress(item)}
                        activeOpacity={0.85}
                      >
                        <Text style={[st.savedActionBtnTxt, active && st.savedActionBtnTxtActive]}>
                          {active ? 'Selected' : 'Use'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={st.savedActionBtn}
                        onPress={() => editSavedAddress(item)}
                        activeOpacity={0.85}
                      >
                        <Text style={st.savedActionBtnTxt}>Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={st.savedDeleteBtn}
                        onPress={() => deleteSavedAddress(item.id)}
                        activeOpacity={0.85}
                      >
                        <Text style={st.savedDelete}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : null}

          {!isCreatingAddress && selectedSavedAddress ? (
            <View style={st.currentAddressCard}>
              <Text style={st.currentAddressLabel}>Selected address</Text>
              <Text style={st.currentAddressTitle}>{selectedSavedAddress.label}</Text>
              <Text style={st.currentAddressText}>{selectedSavedAddress.address}</Text>
            </View>
          ) : null}

          {isCreatingAddress ? (
            <View style={st.addressForm}>
              <View style={st.rowFull}>
                <Text style={st.label}>Address label</Text>
                <TextInput
                  value={addressLabel}
                  onChangeText={setAddressLabel}
                  placeholder="Home, work, condo"
                  style={st.input}
                  autoCapitalize="words"
                />
              </View>

              <View style={st.row}>
                <View style={[st.group, st.groupLeft]}>
                  <Text style={st.label}>First name *</Text>
                  <TextInput value={firstName} onChangeText={setFirstName} placeholder="First name" style={st.input} autoCapitalize="words" />
                </View>
                <View style={st.group}>
                  <Text style={st.label}>Last name *</Text>
                  <TextInput value={lastName} onChangeText={setLastName} placeholder="Last name" style={st.input} autoCapitalize="words" />
                </View>
              </View>
              <View style={st.row}>
                <View style={[st.group, st.groupLeft]}>
                  <Text style={st.label}>Email *</Text>
                  <TextInput value={email} onChangeText={setEmail} placeholder="Email" style={st.input} keyboardType="email-address" autoCapitalize="none" />
                </View>
                <View style={st.group}>
                  <Text style={st.label}>Phone *</Text>
                  <TextInput value={phone} onChangeText={setPhone} placeholder="09171234567" style={st.input} keyboardType="phone-pad" />
                </View>
              </View>
              <View style={st.rowFull}>
                <Text style={st.label}>Complete address *</Text>
                <TextInput value={address} onChangeText={setAddress} placeholder="Street, City, Province, Postal Code" style={[st.input, st.textArea]} multiline textAlignVertical="top" />
              </View>
              <View style={st.rowFull}>
                <Text style={st.label}>Order notes</Text>
                <TextInput value={notes} onChangeText={setNotes} placeholder="Any special requests?" style={[st.input, st.textArea]} multiline textAlignVertical="top" />
              </View>

              <TouchableOpacity style={st.saveAddressBtn} onPress={saveCurrentAddress} activeOpacity={0.9}>
                <Text style={st.saveAddressBtnTxt}>{selectedSavedAddress ? 'Update saved address' : 'Save address'}</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        {/* Payment Method */}
        <View style={st.card}>
          <Text style={st.sectionTitle}>Payment method</Text>
          {PAYMENT_METHODS.map(method => {
            const active = paymentMethod === method.id;
            return (
              <TouchableOpacity
                key={method.id}
                style={[st.paymentRow, active && st.paymentRowActive]}
                onPress={() => setPaymentMethod(method.id)}
                activeOpacity={0.85}
              >
                <Text style={st.paymentEmoji}>{method.emoji}</Text>
                <View style={st.paymentTextWrap}>
                  <View style={st.paymentLabelRow}>
                    <Text style={[st.paymentLabel, active && st.paymentLabelActive]}>{method.label}</Text>
                    {/* PayMongo badge */}
                    {method.usePaymongo && (
                      <View style={st.pmBadge}>
                        <Text style={st.pmBadgeTxt}>via PayMongo</Text>
                      </View>
                    )}
                  </View>
                  <Text style={st.paymentSub}>{method.sub}</Text>
                </View>
                <View style={[st.radio, active && st.radioActive]}>
                  {active ? <View style={st.radioDot} /> : null}
                </View>
              </TouchableOpacity>
            );
          })}

          {/* PayMongo info notice */}
          {payment?.usePaymongo && (
            <View style={st.pmInfo}>
              <Text style={st.pmInfoIcon}>🔒</Text>
              <Text style={st.pmInfoText}>
                You'll be redirected to <Text style={st.pmInfoBold}>{payment.label}</Text> to authorize payment securely. Return here once done.
              </Text>
            </View>
          )}
        </View>

        {/* Order Summary */}
        <View style={st.card}>
          <Text style={st.sectionTitle}>Order summary</Text>
          <View style={st.summaryRow}><Text style={st.summaryLabel}>Subtotal</Text><Text style={st.summaryValue}>{formatMoney(subtotal)}</Text></View>
          <View style={st.summaryRow}><Text style={st.summaryLabel}>Shipping</Text><Text style={st.summaryValue}>{shipping === 0 ? 'Free' : formatMoney(shipping)}</Text></View>
          <View style={[st.summaryRow, st.totalRow]}>
            <Text style={st.totalLabel}>Total</Text>
            <Text style={st.totalValue}>{formatMoney(total)}</Text>
          </View>

          <TouchableOpacity
            style={[st.submitBtn, checkingOut && st.submitBtnDisabled]}
            onPress={handleSubmit}
            activeOpacity={0.9}
            disabled={checkingOut}
          >
            {checkingOut
              ? <ActivityIndicator color={C.white} />
              : <Text style={st.submitBtnTxt}>
                  {payment?.usePaymongo ? `Pay with ${payment.label}` : 'Place order'}
                </Text>
            }
          </TouchableOpacity>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root:              { flex: 1, backgroundColor: C.white },
  header:            { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingTop: TOP_INSET + 12, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  backBtn:           { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backTxt:           { fontSize: 22, color: C.black },
  headerTitle:       { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '800', letterSpacing: 2, color: C.black },
  headerCount:       { width: 72, textAlign: 'right', fontSize: 11, fontWeight: '600', color: C.inkSoft },
  content:           { padding: 16, paddingBottom: 28 },
  card:              { backgroundColor: C.white, borderWidth: 1, borderColor: C.border, borderRadius: 2, padding: 16, marginBottom: 12 },
  sectionHeaderRow:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  sectionTitle:      { fontSize: 15, fontWeight: '800', color: C.black, marginBottom: 14 },
  sectionAction:     { fontSize: 11, fontWeight: '800', color: C.inkSoft, letterSpacing: 0.6, textTransform: 'uppercase' },
  savedBlock:        { marginBottom: 12 },
  savedHint:         { fontSize: 11, color: C.inkSoft, marginBottom: 10 },
  savedCard:         { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', borderWidth: 1, borderColor: C.border, borderRadius: 2, padding: 12, marginBottom: 8, backgroundColor: C.white },
  savedCardActive:   { borderColor: C.black, backgroundColor: 'rgba(13,13,13,0.03)' },
  savedCardMain:     { flex: 1, paddingRight: 12 },
  savedCardHead:     { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  savedLabel:        { flex: 1, fontSize: 13, fontWeight: '800', color: C.ink },
  savedLabelActive:  { color: C.black },
  savedMeta:         { fontSize: 10, fontWeight: '700', color: C.inkSoft, letterSpacing: 0.2, marginBottom: 3 },
  savedAddress:      { fontSize: 12, color: C.inkSoft, lineHeight: 17 },
  savedPill:         { backgroundColor: C.black, borderRadius: 20, paddingHorizontal: 7, paddingVertical: 2 },
  savedPillTxt:      { fontSize: 9, fontWeight: '700', color: C.white, letterSpacing: 0.3 },
  savedActions:      { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12, flexWrap: 'wrap' },
  savedActionBtn:    { minHeight: 30, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  savedActionBtnActive:{ borderColor: C.black, backgroundColor: C.black },
  savedActionBtnTxt: { fontSize: 11, fontWeight: '800', color: C.ink },
  savedActionBtnTxtActive:{ color: C.white },
  savedDeleteBtn:    { minHeight: 30, paddingHorizontal: 12, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(157,90,90,0.08)' },
  savedDelete:       { fontSize: 11, fontWeight: '800', color: '#9D5A5A' },
  currentAddressCard:{ borderWidth: 1, borderColor: C.border, borderRadius: 2, backgroundColor: 'rgba(13,13,13,0.02)', padding: 12, marginBottom: 12 },
  currentAddressLabel:{ fontSize: 10, fontWeight: '800', color: C.inkSoft, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 6 },
  currentAddressTitle:{ fontSize: 13, fontWeight: '800', color: C.black, marginBottom: 4 },
  currentAddressText: { fontSize: 12, color: C.ink, lineHeight: 18 },
  addressForm:       { marginTop: 4 },
  lineItem:          { flexDirection: 'row', marginBottom: 12 },
  thumb:             { width: 56, height: 68, borderRadius: 2, backgroundColor: C.cream, marginRight: 10 },
  thumbFallback:     { width: 56, height: 68, borderRadius: 2, backgroundColor: C.cream, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  thumbFallbackTxt:  { fontSize: 11, fontWeight: '800', color: C.black },
  lineBody:          { flex: 1 },
  lineName:          { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 4 },
  lineMeta:          { fontSize: 11, color: C.inkSoft, marginBottom: 4 },
  linePrice:         { fontSize: 12, fontWeight: '800', color: C.black },
  row:               { flexDirection: 'row', marginBottom: 12 },
  rowFull:           { marginBottom: 12 },
  group:             { flex: 1 },
  groupLeft:         { marginRight: 12 },
  label:             { fontSize: 11, fontWeight: '800', color: C.ink, letterSpacing: 1, marginBottom: 6, textTransform: 'uppercase' },
  input:             { borderWidth: 1, borderColor: C.border, borderRadius: 2, paddingHorizontal: 12, paddingVertical: 12, fontSize: 14, color: C.ink, backgroundColor: C.white },
  textArea:          { minHeight: 100, textAlignVertical: 'top' },
  saveAddressBtn:    { borderWidth: 1, borderColor: C.black, backgroundColor: 'rgba(13,13,13,0.04)', borderRadius: 2, paddingVertical: 13, alignItems: 'center', marginTop: 2, marginBottom: 12 },
  saveAddressBtnTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 0.3, color: C.black },
  paymentRow:        { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderWidth: 1, borderColor: C.border, borderRadius: 2, marginBottom: 10 },
  paymentRowActive:  { backgroundColor: 'rgba(196,160,160,0.06)' },
  paymentEmoji:      { fontSize: 20, width: 28, textAlign: 'center', marginRight: 12 },
  paymentTextWrap:   { flex: 1 },
  paymentLabelRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paymentLabel:      { fontSize: 13, fontWeight: '700', color: C.ink },
  paymentLabelActive:{ color: C.black },
  paymentSub:        { fontSize: 11, color: C.inkSoft, marginTop: 2 },
  radio:             { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  radioActive:       { borderColor: C.black },
  radioDot:          { width: 8, height: 8, borderRadius: 4, backgroundColor: C.black },

  // PayMongo badge
  pmBadge:     { backgroundColor: C.black, borderRadius: 20, paddingHorizontal: 7, paddingVertical: 2 },
  pmBadgeTxt:  { fontSize: 9, fontWeight: '700', color: C.white, letterSpacing: 0.3 },

  // PayMongo info notice
  pmInfo:      { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: 'rgba(143,175,140,0.1)', borderRadius: 6, padding: 12, marginTop: 4, borderWidth: 1, borderColor: 'rgba(143,175,140,0.2)' },
  pmInfoIcon:  { fontSize: 16 },
  pmInfoText:  { flex: 1, fontSize: 12, color: C.ink, lineHeight: 18 },
  pmInfoBold:  { fontWeight: '700', color: C.black },

  summaryRow:  { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel:{ fontSize: 13, color: C.inkSoft },
  summaryValue:{ fontSize: 13, fontWeight: '600', color: C.ink },
  totalRow:    { marginTop: 4, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.border, marginBottom: 14 },
  totalLabel:  { fontSize: 15, fontWeight: '800', color: C.black },
  totalValue:  { fontSize: 15, fontWeight: '800', color: C.black },
  submitBtn:        { backgroundColor: C.black, borderRadius: 2, paddingVertical: 16, alignItems: 'center' },
  submitBtnDisabled:{ opacity: 0.65 },
  submitBtnTxt:     { fontSize: 12, fontWeight: '800', letterSpacing: 0.3, color: C.white },
  emptyText:        { fontSize: 13, color: C.inkSoft },
});