// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import {
  Alert,
  FlatList,
  Image,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import getImageSource from '../utils/images';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearCart,
  removeFromCart,
  updateCartQty,
} from '../app/reducers/cart';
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

const SHIPPING_FREE_MIN = 75;
const formatMoney = value => {
  const num = Number(value) || 0;
  return `₱${num.toLocaleString()}`;
};

export default function BagScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const items = useSelector(state => state.cart?.items ?? []);
  const itemCount = useSelector(state => state.cart?.itemCount ?? 0);
  const subtotal = useSelector(state => state.cart?.subtotal ?? 0);

  const shipping = useMemo(() => {
    if (itemCount === 0) return 0;
    return subtotal >= SHIPPING_FREE_MIN ? 0 : 6.95;
  }, [subtotal, itemCount]);

  const total = subtotal + shipping;
  const amountToFreeShip = Math.max(0, SHIPPING_FREE_MIN - subtotal);

  const go = (routeName, params) => {
    if (!routeName) return;
    try {
      navigation.navigate(routeName, params);
    } catch (_) {
      try {
        navigation.navigate(routeName);
      } catch (__) {}
    }
  };

  const handleCheckout = () => {
    if (itemCount === 0) return;
    const checkoutRoute = ROUTES.CHECKOUT;
    if (checkoutRoute) {
      go(checkoutRoute, { subtotal, shipping, total });
    } else {
      Alert.alert(
        'Checkout',
        `Total: ${formatMoney(total)}\n\nAdd a CHECKOUT route in your navigator to continue.`,
      );
    }
  };

  const confirmClear = () => {
    if (itemCount === 0) return;
    Alert.alert('Empty bag?', 'Remove all items from your bag?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Empty bag', style: 'destructive', onPress: () => dispatch(clearCart()) },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={st.lineItem}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() =>
          go(ROUTES.PRODUCT_DETAIL || ROUTES.PRODUCTS, {
            productId: item.productId,
            product: item,
          })
        }
      >
          <Image source={getImageSource(item.image)} style={st.thumb} resizeMode="cover" />
      </TouchableOpacity>

      <View style={st.lineBody}>
        <Text style={st.lineName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={st.lineMeta}>
          Size {item.size} · {formatMoney(item.price)}
        </Text>

        <View style={st.qtyRow}>
          <TouchableOpacity
            style={st.qtyBtn}
            onPress={() => dispatch(updateCartQty(item.cartItemId, item.qty - 1))}
          >
            <Text style={st.qtyBtnTxt}>−</Text>
          </TouchableOpacity>
          <Text style={st.qtyValue}>{item.qty}</Text>
          <TouchableOpacity
            style={st.qtyBtn}
            onPress={() => dispatch(updateCartQty(item.cartItemId, item.qty + 1))}
          >
            <Text style={st.qtyBtnTxt}>+</Text>
          </TouchableOpacity>

          <Text style={st.lineTotal}>{formatMoney(item.price * item.qty)}</Text>
        </View>
      </View>

      <TouchableOpacity
        style={st.removeBtn}
        onPress={() => dispatch(removeFromCart(item.cartItemId))}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={st.removeTxt}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  const ListEmpty = (
    <View style={st.empty}>
      <Text style={st.emptyEmoji}>🛍️</Text>
      <Text style={st.emptyTitle}>Your bag is empty</Text>
      <Text style={st.emptySub}>Add pieces you love — checkout is only a few taps away.</Text>
      <TouchableOpacity style={st.emptyBtn} onPress={() => go(ROUTES.PRODUCTS)} activeOpacity={0.85}>
        <Text style={st.emptyBtnTxt}>Start shopping</Text>
      </TouchableOpacity>
    </View>
  );

  const ListFooter =
    itemCount > 0 ? (
      <View style={st.summary}>
        {amountToFreeShip > 0 ? (
          <Text style={st.freeShipHint}>
            Add {formatMoney(amountToFreeShip)} more for free shipping
          </Text>
        ) : (
          <Text style={st.freeShipHint}>You qualify for free shipping</Text>
        )}

        <View style={st.summaryRow}>
          <Text style={st.summaryLabel}>Subtotal</Text>
          <Text style={st.summaryValue}>{formatMoney(subtotal)}</Text>
        </View>
        <View style={st.summaryRow}>
          <Text style={st.summaryLabel}>Shipping</Text>
          <Text style={st.summaryValue}>
            {shipping === 0 ? 'Free' : formatMoney(shipping)}
          </Text>
        </View>
        <View style={[st.summaryRow, st.totalRow]}>
          <Text style={st.totalLabel}>Total</Text>
          <Text style={st.totalValue}>{formatMoney(total)}</Text>
        </View>

        <TouchableOpacity style={st.checkoutBtn} onPress={handleCheckout} activeOpacity={0.9}>
          <Text style={st.checkoutBtnTxt}>Checkout · {formatMoney(total)}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={st.continueBtn} onPress={() => go(ROUTES.PRODUCTS)} activeOpacity={0.8}>
          <Text style={st.continueBtnTxt}>Continue shopping</Text>
        </TouchableOpacity>

        <TouchableOpacity style={st.clearBtn} onPress={confirmClear} activeOpacity={0.8}>
          <Text style={st.clearBtnTxt}>Empty bag</Text>
        </TouchableOpacity>
      </View>
    ) : null;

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
        <Text style={st.headerTitle}>YOUR BAG</Text>
        <Text style={st.headerCount}>{itemCount} {itemCount === 1 ? 'item' : 'items'}</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={item => item.cartItemId}
        renderItem={renderItem}
        contentContainerStyle={[st.listContent, itemCount === 0 && st.listEmpty]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        ItemSeparatorComponent={() => <View style={st.separator} />}
      />
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backTxt: { fontSize: 22, color: C.black },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
    color: C.black,
  },
  headerCount: {
    width: 56,
    textAlign: 'right',
    fontSize: 11,
    fontWeight: '600',
    color: C.inkSoft,
  },

  listContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  listEmpty: { flexGrow: 1, justifyContent: 'center' },

  lineItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    gap: 12,
  },
  thumb: {
    width: 88,
    height: 110,
    backgroundColor: C.cream,
    borderRadius: 2,
  },
  lineBody: { flex: 1, minWidth: 0 },
  lineName: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 4 },
  lineMeta: { fontSize: 11, color: C.inkSoft, marginBottom: 10 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnTxt: { fontSize: 16, fontWeight: '400', color: C.black },
  qtyValue: { fontSize: 13, fontWeight: '700', color: C.black, minWidth: 20, textAlign: 'center' },
  lineTotal: { marginLeft: 'auto', fontSize: 13, fontWeight: '800', color: C.black },
  removeBtn: { padding: 4 },
  removeTxt: { fontSize: 14, color: C.inkSoft, fontWeight: '600' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: C.border },

  empty: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 48 },
  emptyEmoji: { fontSize: 40, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: C.black, marginBottom: 8 },
  emptySub: { fontSize: 14, color: C.inkSoft, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  emptyBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    backgroundColor: C.black,
    borderRadius: 2,
  },
  emptyBtnTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: C.white },

  summary: { paddingTop: 20, paddingBottom: 8 },
  freeShipHint: {
    fontSize: 11,
    fontWeight: '600',
    color: C.sageDeep,
    textAlign: 'center',
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: { fontSize: 13, color: C.inkSoft },
  summaryValue: { fontSize: 13, fontWeight: '600', color: C.ink },
  totalRow: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    marginBottom: 20,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: C.black },
  totalValue: { fontSize: 15, fontWeight: '800', color: C.black },

  checkoutBtn: {
    backgroundColor: C.black,
    paddingVertical: 16,
    alignItems: 'center',
    borderRadius: 2,
    marginBottom: 12,
  },
  checkoutBtnTxt: { fontSize: 13, fontWeight: '800', letterSpacing: 0.8, color: C.white },
  continueBtn: { alignItems: 'center', paddingVertical: 12, marginBottom: 4 },
  continueBtnTxt: { fontSize: 12, fontWeight: '700', color: C.black },
  clearBtn: { alignItems: 'center', paddingVertical: 8 },
  clearBtnTxt: { fontSize: 11, fontWeight: '600', color: C.inkSoft },
});

