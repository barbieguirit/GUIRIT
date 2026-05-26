// @ts-nocheck

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSelector } from 'react-redux';
import { requestJsonWithFallback } from '../app/api/auth';
import { ROUTES } from '../utils';

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  blush: '#C4A0A0',
  sageDeep: '#5C7A5A',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'delivered', label: 'Delivered' },
];

const ORDERS_STORAGE_KEY = 'latest_orders';

const normalizeOrder = raw => {
  if (!raw) return null;

  const items = Array.isArray(raw.items) ? raw.items : [];
  const itemCount =
    Number(raw.itemCount) ||
    items.reduce((sum, item) => sum + (item.qty || 0), 0) ||
    1;
  const preview =
    raw.preview ||
    items
      .map(item => item.name)
      .filter(Boolean)
      .slice(0, 3)
      .join(', ') ||
    'Order items';

  return {
    id: String(raw.id || raw.orderId || `ORD-${Date.now().toString().slice(-6)}`),
    date:
      raw.date ||
      new Date().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    items: itemCount,
    total: Number(raw.total) || 0,
    status: raw.status || 'Preparing',
    tone: raw.tone || 'preparing',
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

  return rawOrders.map(normalizeOrder).filter(Boolean);
};

const STATUS_STYLES = {
  transit: { bg: 'rgba(58,120,180,0.14)', text: '#2B5C8A' },
  preparing: { bg: 'rgba(201,169,110,0.18)', text: '#8B6B2F' },
  delivered: { bg: 'rgba(143,175,140,0.18)', text: '#3F6B3C' },
  cancelled: { bg: 'rgba(193,71,74,0.12)', text: '#9A3A3A' },
};

const ACTIVE_STATUSES = ['In Transit', 'Preparing'];

export default function OrdersScreen() {
  const navigation = useNavigation();
  const authData = useSelector(state => state.auth?.data ?? null);

  const [orders, setOrders] = useState([]);
  // ✅ FIX: Only true on the very first load. Never set back to true after that.
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  // Tracks whether we have ever completed a load attempt (success or fail).
  // Used to prevent the spinner from re-appearing on interval ticks.
  const hasLoadedOnce = useRef(false);

  const loadOrders = React.useCallback(async () => {
    try {
      const token =
        authData?.token ??
        authData?.access_token ??
        authData?.jwt ??
        (await AsyncStorage.getItem('token')) ??
        null;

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
          if (nextOrders.length > 0) {
            // ✅ Only trigger a re-render if the order IDs actually changed
            setOrders(prev => {
              const prevIds = prev.map(o => o.id).join(',');
              const nextIds = nextOrders.map(o => o.id).join(',');
              return prevIds === nextIds ? prev : nextOrders;
            });
            return;
          }
        }
      }

      // Fallback: try AsyncStorage cache
      const stored = await AsyncStorage.getItem(ORDERS_STORAGE_KEY);
      const parsed = stored ? JSON.parse(stored) : [];
      const nextOrders = Array.isArray(parsed)
        ? parsed.map(normalizeOrder).filter(Boolean)
        : [];

      if (nextOrders.length > 0) {
        setOrders(prev => {
          const prevIds = prev.map(o => o.id).join(',');
          const nextIds = nextOrders.map(o => o.id).join(',');
          return prevIds === nextIds ? prev : nextOrders;
        });
      }
      // ✅ FIX: If response is empty or fails, do NOT call setOrders([]).
      // Keep whatever was already showing on screen.
    } catch (error) {
      console.warn('[OrdersScreen] Failed to load orders:', error.message);
      // ✅ FIX: Do NOT wipe orders on error. Keep existing data visible.
    } finally {
      // Turn off the initial spinner after the first attempt, regardless of outcome.
      if (!hasLoadedOnce.current) {
        hasLoadedOnce.current = true;
        setLoading(false);
      }
    }
  }, [authData]);

  useFocusEffect(
    React.useCallback(() => {
      // ✅ FIX: Only show the spinner on the very first open.
      // Coming back to this screen (re-focus) should NOT flash the spinner.
      if (!hasLoadedOnce.current) {
        setLoading(true);
      }

      loadOrders();

      // Poll every 10 seconds to pick up new orders silently.
      const timer = setInterval(() => {
        loadOrders();
      }, 10000);

      return () => clearInterval(timer);
    }, [loadOrders]),
  );

  const filtered = useMemo(() => {
    if (filter === 'active') {
      return orders.filter(o => ACTIVE_STATUSES.includes(o.status));
    }
    if (filter === 'delivered') {
      return orders.filter(o => o.status === 'Delivered');
    }
    return orders;
  }, [orders, filter]);

  const stats = useMemo(
    () => ({
      active: orders.filter(o => ACTIVE_STATUSES.includes(o.status)).length,
      delivered: orders.filter(o => o.status === 'Delivered').length,
    }),
    [orders],
  );

  const go = routeName => {
    if (!routeName) return;
    try {
      navigation.navigate(routeName);
    } catch (_) {}
  };

  const viewOrder = order => {
    Alert.alert(
      String(order.id),
      `${order.preview}\n\n${order.items} item${order.items > 1 ? 's' : ''} · ₱${order.total.toFixed(2)}\n${order.status} · ${order.eta}`,
      [
        { text: 'Close', style: 'cancel' },
        ...(order.status === 'Delivered'
          ? [{ text: 'Buy again', onPress: () => go(ROUTES.PRODUCTS) }]
          : [
              {
                text: 'Track order',
                onPress: () => Alert.alert('Tracking', order.eta),
              },
            ]),
      ],
    );
  };

  const renderOrder = ({ item }) => {
    const tone = STATUS_STYLES[item.tone] || STATUS_STYLES.transit;
    const canTrack = ACTIVE_STATUSES.includes(item.status);

    return (
      <TouchableOpacity style={st.card} onPress={() => viewOrder(item)} activeOpacity={0.9}>
        <View style={st.cardTop}>
          <View style={st.cardLeft}>
            <Text style={st.orderId}>{item.id}</Text>
            <Text style={st.orderDate}>{item.date}</Text>
          </View>
          <View style={[st.badge, { backgroundColor: tone.bg }]}>
            <Text style={[st.badgeText, { color: tone.text }]}>{item.status}</Text>
          </View>
        </View>

        <Text style={st.preview} numberOfLines={2}>
          {item.preview}
        </Text>

        <View style={st.cardMeta}>
          <Text style={st.metaText}>
            {item.items} item{item.items > 1 ? 's' : ''} · ₱{item.total.toFixed(2)}
          </Text>
          <Text style={st.eta}>{item.eta}</Text>
        </View>

        <View style={st.actions}>
          <TouchableOpacity style={st.btnOutline} onPress={() => viewOrder(item)}>
            <Text style={st.btnOutlineTxt}>Details</Text>
          </TouchableOpacity>
          {canTrack ? (
            <TouchableOpacity
              style={st.btnPrimary}
              onPress={() => Alert.alert('Tracking', `${item.id}\n${item.eta}`)}
            >
              <Text style={st.btnPrimaryTxt}>Track</Text>
            </TouchableOpacity>
          ) : item.status === 'Delivered' ? (
            <TouchableOpacity style={st.btnPrimary} onPress={() => go(ROUTES.PRODUCTS)}>
              <Text style={st.btnPrimaryTxt}>Buy again</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={st.header}>
        <TouchableOpacity
          style={st.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text style={st.backTxt}>←</Text>
        </TouchableOpacity>
        <View style={st.headerCenter}>
          <Text style={st.headerTitle}>YOUR ORDERS</Text>
          <Text style={st.headerSub}>
            {stats.active} active · {stats.delivered} delivered
          </Text>
        </View>
        <View style={st.backBtn} />
      </View>

      <View style={st.filterRow}>
        {FILTERS.map(f => {
          const active = filter === f.id;
          return (
            <TouchableOpacity
              key={f.id}
              style={[st.filterChip, active && st.filterChipActive]}
              onPress={() => setFilter(f.id)}
              activeOpacity={0.8}
            >
              <Text style={[st.filterLabel, active && st.filterLabelActive]}>{f.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={st.loadingWrap}>
          <ActivityIndicator size="small" color={C.black} />
          <Text style={st.loadingTxt}>Loading your orders...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderOrder}
          contentContainerStyle={st.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={st.separator} />}
          ListEmptyComponent={
            <View style={st.empty}>
              <Text style={st.emptyEmoji}>📦</Text>
              <Text style={st.emptyTitle}>No orders yet</Text>
              <Text style={st.emptySub}>
                Your latest checkout will appear here after you place an order.
              </Text>
              <TouchableOpacity style={st.emptyBtn} onPress={() => go(ROUTES.PRODUCTS)}>
                <Text style={st.emptyBtnTxt}>Shop now</Text>
              </TouchableOpacity>
            </View>
          }
          ListFooterComponent={
            filtered.length > 0 ? (
              <TouchableOpacity
                style={st.helpLink}
                onPress={() =>
                  Alert.alert('Help', 'Contact support@verabelle.com for order help.')
                }
              >
                <Text style={st.helpLinkTxt}>Need help with an order? →</Text>
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 20) + 8 : 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backTxt: { fontSize: 22, color: C.black },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 13, fontWeight: '800', letterSpacing: 2, color: C.black },
  headerSub: { fontSize: 11, color: C.inkSoft, marginTop: 4 },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
  },
  filterChipActive: { backgroundColor: C.black, borderColor: C.black },
  filterLabel: { fontSize: 12, fontWeight: '600', color: C.ink },
  filterLabelActive: { color: C.white },
  listContent: { padding: 16, paddingBottom: 32 },
  separator: { height: 12 },
  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingTxt: { marginTop: 10, fontSize: 13, color: C.inkSoft, fontWeight: '600' },
  card: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 14,
    backgroundColor: C.white,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  cardLeft: { flex: 1 },
  orderId: { fontSize: 14, fontWeight: '800', color: C.black },
  orderDate: { fontSize: 11, color: C.inkSoft, marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  preview: { fontSize: 12, color: C.ink, lineHeight: 18, marginBottom: 10 },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metaText: { fontSize: 11, fontWeight: '600', color: C.inkSoft },
  eta: { fontSize: 11, fontWeight: '700', color: C.sageDeep },
  actions: { flexDirection: 'row', gap: 8 },
  btnOutline: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
  },
  btnOutlineTxt: { fontSize: 11, fontWeight: '700', color: C.black },
  btnPrimary: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: C.black,
    borderRadius: 2,
  },
  btnPrimaryTxt: { fontSize: 11, fontWeight: '800', color: C.white },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyEmoji: { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: C.black, marginBottom: 6 },
  emptySub: {
    fontSize: 13,
    color: C.inkSoft,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  emptyBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: C.black,
    borderRadius: 2,
  },
  emptyBtnTxt: { fontSize: 12, fontWeight: '800', color: C.white },
  helpLink: { alignItems: 'center', paddingTop: 20, paddingBottom: 8 },
  helpLinkTxt: { fontSize: 12, fontWeight: '600', color: C.inkSoft },
});
