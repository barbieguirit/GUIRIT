// @ts-nocheck

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDispatch, useSelector } from 'react-redux';
import { userLogout } from '../app/reducers/auth';
import { showAuth } from '../app/reducers/ui';
import { requestJsonWithFallback } from '../app/api/auth';
import { ROUTES } from '../utils';

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  blush: '#C4A0A0',
  sageDeep: '#5C7A5A',
  gold: '#C9A96E',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
};

const QUICK_LINKS = [
  { label: 'Orders', sub: 'Track & returns', emoji: '📦', route: 'ORDERS' },
  { label: 'Wishlist', sub: 'Saved items', emoji: '♡', route: 'WISHLIST' },
  { label: 'Bag', sub: 'Your cart', emoji: '🛍', route: 'CART' },
];

const ACCOUNT_MENU = [
  { label: 'Personal details', sub: 'Name, email, phone', emoji: '👤' },
  { label: 'Delivery addresses', sub: 'Home, work & more', emoji: '📍' },
  { label: 'Payment methods', sub: 'Cards & wallets', emoji: '💳' },
  { label: 'Order history', sub: 'Receipts & invoices', emoji: '📄', route: 'ORDERS' },
];

const HELP_MENU = [
  { label: 'Shipping & returns', emoji: '🚚' },
  { label: 'Size guide', emoji: '📏' },
  { label: 'Contact us', emoji: '💬' },
  { label: 'Notifications', emoji: '🔔' },
];

const ORDERS_STORAGE_KEY = 'latest_orders';

const normalizeRecentOrder = raw => {
  if (!raw) return null;

  const items = Array.isArray(raw.items) ? raw.items : [];
  const itemCount = Number(raw.itemCount) || items.reduce((sum, item) => sum + (item.qty || 0), 0) || 1;
  const preview =
    raw.preview ||
    items
      .map(item => item.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') ||
    'Order items';

  return {
    id: raw.id || raw.orderId || `ORD-${Date.now().toString().slice(-6)}`,
    date: raw.date || new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
    items: itemCount,
    total: Number(raw.total) || 0,
    status: raw.status || 'Preparing',
    eta: raw.eta || 'Estimated delivery in 3–5 business days',
    preview,
  };
};

const normalizeOrdersResponse = data => {
  if (!data) return [];

  const rawOrders = Array.isArray(data)
    ? data
    : Array.isArray(data.orders)
      ? data.orders
      : Array.isArray(data.items)
        ? data.items
        : data.order
          ? [data.order]
          : [];

  return rawOrders.map(normalizeRecentOrder).filter(Boolean);
};

export default function ProfileScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const authData = useSelector(s => s.auth?.data ?? null);
  const isLoggedIn = useSelector(s => s.auth?.isLoggedIn ?? false);
  const user = authData?.user ?? authData ?? null;
  const cartCount = useSelector(s => s.cart?.itemCount ?? 0);
  const [recentOrder, setRecentOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(true);

  const emailDisplay = user?.email ?? 'guest@verabelle.com';
  const initial = emailDisplay?.[0]?.toUpperCase() ?? 'G';
  const displayName = user?.name || emailDisplay.split('@')[0];
  const isGuest = !isLoggedIn || !user?.email || emailDisplay.includes('guest');

  const loadRecentOrder = useCallback(async () => {
    try {
      const token = authData?.token ?? authData?.access_token ?? authData?.jwt ?? (await AsyncStorage.getItem('token')) ?? null;

      if (token) {
        const { response, data } = await requestJsonWithFallback('/api/mobile/orders', {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const nextOrders = normalizeOrdersResponse(data);
          setRecentOrder(nextOrders.length > 0 ? nextOrders[0] : null);
          return;
        }
      }

      const stored = await AsyncStorage.getItem(ORDERS_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      const nextOrder = Array.isArray(parsed) && parsed.length > 0 ? normalizeRecentOrder(parsed[0]) : null;
      setRecentOrder(nextOrder);
    } catch (error) {
      console.warn('[ProfileScreen] Failed to load recent order:', error.message);
      setRecentOrder(null);
    } finally {
      setLoadingOrder(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoadingOrder(true);
      loadRecentOrder();
    }, [loadRecentOrder]),
  );

  const go = routeKey => {
    const route = ROUTES[routeKey];
    if (!route) {
      Alert.alert('Coming soon', 'This section will be available in a future update.');
      return;
    }
    try {
      navigation.navigate(route);
    } catch (_) {
      Alert.alert('Navigation', `Could not open ${route}. Add it to your navigator.`);
    }
  };

  const handleLogout = () =>
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => dispatch(userLogout()) },
    ]);

  const handleMenuPress = item => {
    if (item.route) {
      go(item.route);
      return;
    }
    Alert.alert(item.label, 'This section is coming soon.');
  };

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={st.header}>
        <Text style={st.headerTitle}>YOU</Text>
        {!isGuest && (
          <TouchableOpacity style={st.editBtn} onPress={() => handleMenuPress({ label: 'Edit profile' })}>
            <Text style={st.editBtnTxt}>Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        style={st.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scrollContent}
      >
        <View style={st.profileCard}>
          <View style={st.avatar}>
            <Text style={st.avatarText}>{initial}</Text>
          </View>
          <View style={st.profileMeta}>
            <Text style={st.greeting}>{isGuest ? 'Welcome' : `Hi, ${displayName}`}</Text>
            <Text style={st.email}>{emailDisplay}</Text>
            {!isGuest && (
              <View style={st.loyaltyPill}>
                <Text style={st.loyaltyTxt}>VERABELLE MEMBER</Text>
              </View>
            )}
          </View>
        </View>

        {isGuest ? (
          <TouchableOpacity
            style={st.signInBanner}
            onPress={() => {
              dispatch(showAuth(true));
            }}
            activeOpacity={0.9}
          >
            <Text style={st.signInTitle}>Sign in for faster checkout</Text>
            <Text style={st.signInSub}>Save addresses, track orders, and sync your bag.</Text>
            <Text style={st.signInCta}>Continue →</Text>
          </TouchableOpacity>
        ) : null}

        <View style={st.quickRow}>
          {QUICK_LINKS.map(link => (
            <TouchableOpacity
              key={link.label}
              style={st.quickCard}
              onPress={() => go(link.route)}
              activeOpacity={0.85}
            >
              <Text style={st.quickEmoji}>{link.emoji}</Text>
              <Text style={st.quickLabel}>{link.label}</Text>
              <Text style={st.quickSub}>{link.sub}</Text>
              {link.route === 'CART' && cartCount > 0 && (
                <View style={st.quickBadge}>
                  <Text style={st.quickBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {loadingOrder ? (
          <View style={st.orderCardLoading}>
            <ActivityIndicator size="small" color={C.black} />
            <Text style={st.orderCardLoadingTxt}>Loading your latest order...</Text>
          </View>
        ) : recentOrder ? (
          <TouchableOpacity style={st.orderCard} onPress={() => go('ORDERS')} activeOpacity={0.9}>
            <View style={{ flex: 1 }}>
              <Text style={st.orderCardLabel}>RECENT ORDER</Text>
              <Text style={st.orderCardId}>{recentOrder.id} · {recentOrder.status}</Text>
              <Text style={st.orderCardEta}>{recentOrder.eta}</Text>
              <Text style={st.orderCardPreview} numberOfLines={1}>{recentOrder.preview}</Text>
            </View>
            <Text style={st.orderCardArrow}>→</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={st.orderCard} onPress={() => go('ORDERS')} activeOpacity={0.9}>
            <View style={{ flex: 1 }}>
              <Text style={st.orderCardLabel}>RECENT ORDER</Text>
              <Text style={st.orderCardId}>No recent order yet</Text>
              <Text style={st.orderCardEta}>Your latest checkout will show here.</Text>
            </View>
            <Text style={st.orderCardArrow}>→</Text>
          </TouchableOpacity>
        )}

        <Text style={st.sectionLabel}>MY ACCOUNT</Text>
        <View style={st.menuBlock}>
          {ACCOUNT_MENU.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              style={[st.menuRow, i < ACCOUNT_MENU.length - 1 && st.menuBorder]}
              onPress={() => handleMenuPress(item)}
              activeOpacity={0.8}
            >
              <Text style={st.menuEmoji}>{item.emoji}</Text>
              <View style={st.menuTextWrap}>
                <Text style={st.menuLabel}>{item.label}</Text>
                <Text style={st.menuSub}>{item.sub}</Text>
              </View>
              <Text style={st.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={st.sectionLabel}>HELP</Text>
        <View style={st.menuBlock}>
          {HELP_MENU.map((item, i) => (
            <TouchableOpacity
              key={item.label}
              style={[st.menuRow, i < HELP_MENU.length - 1 && st.menuBorder]}
              onPress={() => handleMenuPress(item)}
              activeOpacity={0.8}
            >
              <Text style={st.menuEmoji}>{item.emoji}</Text>
              <Text style={[st.menuLabel, { flex: 1 }]}>{item.label}</Text>
              <Text style={st.menuArrow}>›</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={st.shopBtn} onPress={() => go('PRODUCTS')} activeOpacity={0.9}>
          <Text style={st.shopBtnTxt}>Continue shopping</Text>
        </TouchableOpacity>

        {!isGuest && (
          <TouchableOpacity style={st.signOutBtn} onPress={handleLogout} activeOpacity={0.8}>
            <Text style={st.signOutTxt}>Sign out</Text>
          </TouchableOpacity>
        )}

        <View style={st.footer}>
          <Text style={st.footerBrand}>VERABELLE</Text>
          <Text style={st.footerTxt}>Customer app · v1.0.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 20) + 8 : 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  headerTitle: { fontSize: 14, fontWeight: '800', letterSpacing: 2, color: C.black },
  editBtn: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: C.border, borderRadius: 2 },
  editBtnTxt: { fontSize: 11, fontWeight: '700', color: C.black },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: C.cream,
    borderRadius: 2,
    marginBottom: 16,
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '800', color: C.white },
  profileMeta: { flex: 1, minWidth: 0 },
  greeting: { fontSize: 18, fontWeight: '800', color: C.black, marginBottom: 2 },
  email: { fontSize: 12, color: C.inkSoft, marginBottom: 8 },
  loyaltyPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: C.white,
    borderRadius: 2,
  },
  loyaltyTxt: { fontSize: 9, fontWeight: '800', letterSpacing: 1, color: C.gold },
  signInBanner: {
    backgroundColor: C.black,
    padding: 18,
    borderRadius: 2,
    marginBottom: 16,
  },
  signInTitle: { fontSize: 14, fontWeight: '800', color: C.white, marginBottom: 4 },
  signInSub: { fontSize: 12, color: 'rgba(255,255,255,0.65)', lineHeight: 18, marginBottom: 10 },
  signInCta: { fontSize: 12, fontWeight: '700', color: C.white },
  quickRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  quickCard: {
    flex: 1,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 12,
    alignItems: 'center',
    position: 'relative',
  },
  quickEmoji: { fontSize: 20, marginBottom: 6 },
  quickLabel: { fontSize: 11, fontWeight: '800', color: C.black, marginBottom: 2 },
  quickSub: { fontSize: 9, color: C.inkSoft, textAlign: 'center' },
  quickBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.blush,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  quickBadgeTxt: { fontSize: 9, fontWeight: '800', color: C.white },
  orderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    marginBottom: 20,
    backgroundColor: C.white,
  },
  orderCardLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    marginBottom: 20,
    backgroundColor: C.white,
  },
  orderCardLoadingTxt: { fontSize: 12, color: C.inkSoft, fontWeight: '600' },
  orderCardLabel: { fontSize: 9, fontWeight: '700', letterSpacing: 1.2, color: C.inkSoft, marginBottom: 4 },
  orderCardId: { fontSize: 14, fontWeight: '800', color: C.black, marginBottom: 2 },
  orderCardEta: { fontSize: 11, color: C.sageDeep },
  orderCardPreview: { fontSize: 11, color: C.inkSoft, marginTop: 4 },
  orderCardArrow: { fontSize: 20, color: C.inkSoft },
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: C.inkSoft,
    marginBottom: 8,
  },
  menuBlock: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 20,
    backgroundColor: C.white,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 14,
    gap: 12,
  },
  menuBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  menuEmoji: { fontSize: 18, width: 24, textAlign: 'center' },
  menuTextWrap: { flex: 1, minWidth: 0 },
  menuLabel: { fontSize: 13, fontWeight: '700', color: C.ink },
  menuSub: { fontSize: 11, color: C.inkSoft, marginTop: 2 },
  menuArrow: { fontSize: 18, color: C.inkSoft, fontWeight: '300' },
  shopBtn: {
    backgroundColor: C.black,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 2,
    marginBottom: 12,
  },
  shopBtnTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 0.8, color: C.white },
  signOutBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(193,71,74,0.25)',
    borderRadius: 2,
    backgroundColor: 'rgba(193,71,74,0.06)',
    marginBottom: 8,
  },
  signOutTxt: { fontSize: 13, fontWeight: '700', color: '#c1474a' },
  footer: { alignItems: 'center', paddingTop: 16, gap: 4 },
  footerBrand: { fontSize: 11, fontWeight: '800', letterSpacing: 2, color: C.black },
  footerTxt: { fontSize: 10, color: C.inkSoft },
});
