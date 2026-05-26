// @ts-nocheck

import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ROUTES } from '../utils';

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  sage: '#5C7A5A',
  blush: '#C4A0A0',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
};

const formatMoney = value => {
  const num = Number(value) || 0;
  return `$${num.toFixed(2)}`;
};

export default function OrderSuccessScreen() {
  const navigation = useNavigation();
  const route = useRoute();

  const orderId = route.params?.orderId ?? `ORD-${Date.now().toString().slice(-6)}`;
  const product = route.params?.product;
  const items = route.params?.items;
  const itemCountFromItems = Array.isArray(items)
    ? items.reduce((sum, item) => sum + (item.qty || 0), 0)
    : 0;
  const price = route.params?.price ?? product?.price ?? 0;
  const size = route.params?.size ?? 'M';
  const color = route.params?.color ?? 'Default';
  const qty = route.params?.qty ?? 1;
  const itemCount = (route.params?.itemCount ?? itemCountFromItems) || qty;
  const total = route.params?.total ?? price * qty;
  const showSingle = !items || items.length <= 1;
  const eta = route.params?.eta ?? 'Estimated delivery in 3–5 business days';

  const go = routeName => {
    try {
      navigation.navigate(routeName);
    } catch (_) {
      try {
        navigation.reset({ index: 0, routes: [{ name: routeName }] });
      } catch (__) {}
    }
  };

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <ScrollView
        contentContainerStyle={st.scroll}
        showsVerticalScrollIndicator={false}
      >
        <View style={st.iconWrap}>
          <View style={st.iconCircle}>
            <Text style={st.iconCheck}>✓</Text>
          </View>
        </View>

        <Text style={st.brand}>VERABELLE</Text>
        <Text style={st.title}>Order confirmed</Text>
        <Text style={st.sub}>Thank you — we are preparing your order.</Text>

        <View style={st.orderPill}>
          <Text style={st.orderPillLabel}>ORDER</Text>
          <Text style={st.orderPillId}>{orderId}</Text>
        </View>

        <View style={st.summary}>
          <Text style={st.summaryTitle}>ORDER SUMMARY</Text>

          {showSingle ? (
            <>
              <View style={st.summaryRow}>
                <Text style={st.rowLabel}>Item</Text>
                <Text style={st.rowValue} numberOfLines={2}>
                  {product?.name ?? 'Product'}
                </Text>
              </View>
              <View style={st.summaryRow}>
                <Text style={st.rowLabel}>Size</Text>
                <Text style={st.rowValue}>{size}</Text>
              </View>
              <View style={st.summaryRow}>
                <Text style={st.rowLabel}>Color</Text>
                <Text style={st.rowValue}>{color}</Text>
              </View>
              <View style={st.summaryRow}>
                <Text style={st.rowLabel}>Qty</Text>
                <Text style={st.rowValue}>{qty}</Text>
              </View>
            </>
          ) : (
            <>
              {items.map((item, i) => (
                <View key={item.cartItemId || item.id || i} style={st.lineItem}>
                  <Text style={st.lineName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={st.lineMeta}>
                    {item.qty} × {formatMoney(item.price)}
                  </Text>
                </View>
              ))}
              <View style={st.summaryRow}>
                <Text style={st.rowLabel}>Items</Text>
                <Text style={st.rowValue}>{itemCount}</Text>
              </View>
            </>
          )}

          <View style={st.divider} />

          <View style={st.summaryRow}>
            <Text style={st.totalLabel}>Total paid</Text>
            <Text style={st.totalValue}>{formatMoney(total)}</Text>
          </View>

          <Text style={st.eta}>{eta}</Text>
        </View>

        <View style={st.actions}>
          <TouchableOpacity
            style={st.primaryBtn}
            onPress={() => go(ROUTES.ORDERS)}
            activeOpacity={0.9}
          >
            <Text style={st.primaryBtnTxt}>Track your order</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={st.secondaryBtn}
            onPress={() => go(ROUTES.PRODUCTS)}
            activeOpacity={0.85}
          >
            <Text style={st.secondaryBtnTxt}>Continue shopping</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={st.ghostBtn}
            onPress={() => go(ROUTES.HOME)}
            activeOpacity={0.8}
          >
            <Text style={st.ghostBtnTxt}>Back to home</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },

  iconWrap: { marginBottom: 16 },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: C.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCheck: {
    fontSize: 32,
    fontWeight: '800',
    color: C.white,
    marginTop: -2,
  },

  brand: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 3,
    color: C.inkSoft,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: C.black,
    marginBottom: 6,
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    color: C.inkSoft,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 8,
  },

  orderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: C.cream,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 2,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: C.border,
  },
  orderPillLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: C.inkSoft,
  },
  orderPillId: {
    fontSize: 13,
    fontWeight: '800',
    color: C.black,
  },

  summary: {
    width: '100%',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 16,
    marginBottom: 24,
    backgroundColor: C.white,
  },
  summaryTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: C.inkSoft,
    marginBottom: 14,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 12,
  },
  rowLabel: { fontSize: 12, color: C.inkSoft, flex: 1 },
  rowValue: {
    fontSize: 13,
    fontWeight: '600',
    color: C.ink,
    flex: 1.2,
    textAlign: 'right',
  },
  lineItem: {
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  lineName: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 2 },
  lineMeta: { fontSize: 11, color: C.inkSoft },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: C.border,
    marginVertical: 12,
  },
  totalLabel: { fontSize: 14, fontWeight: '800', color: C.black },
  totalValue: { fontSize: 14, fontWeight: '800', color: C.black },
  eta: {
    marginTop: 12,
    fontSize: 12,
    fontWeight: '600',
    color: C.sage,
    textAlign: 'center',
  },

  actions: { width: '100%', gap: 10 },
  primaryBtn: {
    paddingVertical: 16,
    borderRadius: 2,
    backgroundColor: C.black,
    alignItems: 'center',
  },
  primaryBtnTxt: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: C.white,
  },
  secondaryBtn: {
    paddingVertical: 14,
    borderRadius: 2,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: 'center',
  },
  secondaryBtnTxt: { fontSize: 13, fontWeight: '700', color: C.black },
  ghostBtn: { alignItems: 'center', paddingVertical: 10 },
  ghostBtnTxt: { fontSize: 12, fontWeight: '600', color: C.inkSoft },
});
