// @ts-nocheck

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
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
import getImageSource from '../utils/images';
import { useDispatch, useSelector } from 'react-redux';
import { requestJsonWithFallback } from '../app/api/auth';
import { userLogout } from '../app/reducers/auth';
import { clearCart, removeFromCart, updateCartQty } from '../app/reducers/cart';
import { showAuth } from '../app/reducers/ui';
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

const PAYMENT_METHODS = [
  { id: 'gcash', label: 'GCash', sub: 'Pay via e-wallet', emoji: '📱' },
  { id: 'card', label: 'Card', sub: 'Visa · Mastercard', emoji: '💳' },
  { id: 'cod', label: 'Cash on delivery', sub: 'Pay when you receive', emoji: '💵' },
  { id: 'maya', label: 'Maya', sub: 'Pay via Maya wallet', emoji: '🟣' },
];

const SHIPPING_FEE = 6;
const FREE_SHIPPING_MIN = 1500;

const TOP_INSET = Platform.OS === 'android' ? (StatusBar.currentHeight || 0) : 0;

const formatMoney = value => {
  const num = Number(value) || 0;
  return `₱${num.toLocaleString()}`;
};

export default function CartScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);
  const cartItems = useSelector(state => state.cart?.items ?? []);
  const authData = useSelector(state => state.auth?.data ?? null);

  const [checkingOut, setCheckingOut] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('gcash');
  const [firstName, setFirstName] = useState(authData?.user?.firstName ?? authData?.firstName ?? '');
  const [lastName, setLastName] = useState(authData?.user?.lastName ?? authData?.lastName ?? '');
  const [email, setEmail] = useState(authData?.user?.email ?? authData?.email ?? '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  const items = useMemo(() => cartItems || [], [cartItems]);

  useEffect(() => {
    setSelectedIds(prev => {
      const existing = new Set(items.map(item => String(item.cartItemId ?? item.id ?? item.name)));
      const next = prev.filter(id => existing.has(id));
      if (!next.length && items.length) {
        return items.map(item => String(item.cartItemId ?? item.id ?? item.name));
      }
      return next;
    });
  }, [items]);

  const selectedItems = useMemo(
    () => items.filter(item => selectedIds.includes(String(item.cartItemId ?? item.id ?? item.name))),
    [items, selectedIds],
  );

  const subtotal = useMemo(
    () =>
      selectedItems.reduce((sum, item) => {
        const price = Number(item.price) || 0;
        return sum + price * (item.qty ?? 1);
      }, 0),
    [selectedItems],
  );

  const shipping = useMemo(() => {
    if (!selectedItems.length) return 0;
    return subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  }, [selectedItems.length, subtotal]);

  const total = subtotal + shipping;
  const amountToFreeShip = Math.max(0, FREE_SHIPPING_MIN - subtotal);
  const selectedPayment = PAYMENT_METHODS.find(m => m.id === paymentMethod);
  const allSelected = items.length > 0 && selectedIds.length === items.length;

  const go = (route, params) => {
    if (!route) return;
    try {
      navigation.navigate(route, params);
    } catch (_) {
      try {
        navigation.navigate(route);
      } catch (__) {}
    }
  };

  const updateQty = (cartItemId, delta, currentQty) => {
    const nextQty = Math.max(1, (currentQty ?? 1) + delta);
    dispatch(updateCartQty(cartItemId, nextQty));
  };

  const toggleSelected = cartItemId => {
    const id = String(cartItemId);
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (!items.length) return;
    setSelectedIds(allSelected ? [] : items.map(item => String(item.cartItemId ?? item.id ?? item.name)));
  };

  const removeItem = cartItemId => {
    dispatch(removeFromCart(cartItemId));
  };

  const handleCheckout = () => {
    if (!selectedItems.length) {
      Alert.alert('Select items', 'Choose at least one product to checkout.');
      return;
    }
    navigation.navigate(ROUTES.CHECKOUT, {
      items: selectedItems,
      subtotal,
      shipping,
      total: subtotal + shipping,
    });
  };

  const renderItem = ({ item }) => {
    const itemId = item.cartItemId ?? item.id ?? item.name;
    const lineTotal = (Number(item.price) || 0) * (item.qty ?? 1);
    const isSelected = selectedIds.includes(String(itemId));

    return (
      <View style={st.itemCard}>
        <TouchableOpacity style={st.checkboxWrap} onPress={() => toggleSelected(itemId)} activeOpacity={0.8}>
          <View style={[st.checkbox, isSelected && st.checkboxActive]}>
            {isSelected ? <Text style={st.checkboxTxt}>✓</Text> : null}
          </View>
        </TouchableOpacity>
        {item.image ? (
          <Image source={getImageSource(item.image)} style={st.itemImage} resizeMode="cover" />
        ) : (
          <View style={st.imageFallback} />
        )}
        <View style={st.itemInfo}>
          <Text style={st.itemName} numberOfLines={2}>
            {item.name ?? 'Item'}
          </Text>
          <Text style={st.itemMeta}>
            Size {item.size || 'M'}
            {item.color ? ` · ${item.color}` : ''}
          </Text>
          <Text style={st.itemPrice}>{formatMoney(item.price)}</Text>

          <View style={st.qtyRow}>
            <TouchableOpacity style={st.qtyBtn} onPress={() => updateQty(itemId, -1, item.qty)}>
              <Text style={st.qtyBtnTxt}>−</Text>
            </TouchableOpacity>
            <Text style={st.qtyTxt}>{item.qty ?? 1}</Text>
            <TouchableOpacity style={st.qtyBtn} onPress={() => updateQty(itemId, 1, item.qty)}>
              <Text style={st.qtyBtnTxt}>+</Text>
            </TouchableOpacity>
            <Text style={st.lineTotal}>{formatMoney(lineTotal)}</Text>
          </View>

          <TouchableOpacity style={st.removeBtn} onPress={() => removeItem(itemId)}>
            <Text style={st.removeTxt}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );

  };

  const selectedTotal = subtotal + shipping;

  const ListFooter = items.length ? (
    <View style={st.selectionFooter}>
      <TouchableOpacity style={st.selectAllRow} onPress={toggleSelectAll} activeOpacity={0.85}>
        <View style={[st.checkbox, allSelected && st.checkboxActive]}>
          {allSelected ? <Text style={st.checkboxTxt}>✓</Text> : null}
        </View>
        <Text style={st.selectAllTxt}>{allSelected ? 'Unselect all' : 'Select all'}</Text>
        <Text style={st.selectAllMeta}>
          {selectedItems.length} of {items.length} selected
        </Text>
      </TouchableOpacity>

      <View style={st.selectionSummary}>
        <Text style={st.freeShipHint}>
          {selectedItems.length ? `Selected total ${formatMoney(selectedTotal)}` : 'Select items to checkout'}
        </Text>
        <TouchableOpacity
          style={[st.checkoutBtn, !selectedItems.length && st.checkoutBtnDisabled]}
          onPress={handleCheckout}
          activeOpacity={0.9}
          disabled={!selectedItems.length}
        >
          <Text style={st.checkoutTxt}>Proceed to Checkout</Text>
        </TouchableOpacity>
      </View>
    </View>
  ) : null;

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={st.backTxt}>←</Text>
        </TouchableOpacity>
        <Text style={st.headerTitle}>YOUR BAG</Text>
        <Text style={st.headerCount}>
          {cartCount} {cartCount === 1 ? 'item' : 'items'}
        </Text>
      </View>

      <View style={st.body}>
        {items.length ? (
          <FlatList
            data={items}
            keyExtractor={item => String(item.cartItemId ?? item.id ?? item.name)}
            contentContainerStyle={st.listContent}
            renderItem={renderItem}
            ListFooterComponent={ListFooter}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <ScrollView contentContainerStyle={st.emptyContent} showsVerticalScrollIndicator={false}>
            <Text style={st.emptyEmoji}>🛍️</Text>
            <Text style={st.emptyTitle}>Your bag is empty</Text>
            <Text style={st.emptySub}>Add pieces you love — checkout is only a few taps away.</Text>
            <TouchableOpacity style={st.shopBtn} onPress={() => go(ROUTES.PRODUCTS)} activeOpacity={0.9}>
              <Text style={st.shopBtnTxt}>Start shopping</Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: TOP_INSET + 12,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backTxt: { fontSize: 22, color: C.black },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 2,
    color: C.black,
  },
  headerCount: { width: 56, textAlign: 'right', fontSize: 11, fontWeight: '600', color: C.inkSoft },
  body: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 8 },
  checkoutIntro: { marginBottom: 16 },
  checkoutHeader: { fontSize: 24, fontWeight: '800', color: C.black, marginBottom: 6 },
  checkoutSub: { fontSize: 13, color: C.inkSoft, lineHeight: 18 },
  itemCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 12,
    marginBottom: 12,
    backgroundColor: C.white,
  },
  itemImage: { width: 80, height: 100, borderRadius: 2, backgroundColor: C.cream },
  imageFallback: { width: 80, height: 100, borderRadius: 2, backgroundColor: C.cream },
  itemInfo: { flex: 1, marginLeft: 12, minWidth: 0 },
  itemName: { fontSize: 13, fontWeight: '700', color: C.ink, marginBottom: 4 },
  itemMeta: { fontSize: 11, color: C.inkSoft, marginBottom: 4 },
  itemPrice: { fontSize: 12, fontWeight: '600', color: C.inkSoft, marginBottom: 10 },
  qtyRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  qtyBtn: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnTxt: { fontSize: 16, color: C.black },
  qtyTxt: { marginHorizontal: 10, minWidth: 20, textAlign: 'center', fontWeight: '700', color: C.black },
  lineTotal: { marginLeft: 'auto', fontSize: 13, fontWeight: '800', color: C.black },
  removeBtn: { alignSelf: 'flex-start' },
  removeTxt: { fontSize: 11, fontWeight: '600', color: C.inkSoft },
  paymentSection: {
    marginTop: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  paymentTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: C.inkSoft,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 8,
    backgroundColor: C.cream,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    gap: 12,
  },
  paymentRowActive: { backgroundColor: 'rgba(196,160,160,0.06)' },
  paymentEmoji: { fontSize: 20, width: 28, textAlign: 'center' },
  paymentTextWrap: { flex: 1 },
  paymentLabel: { fontSize: 13, fontWeight: '700', color: C.ink },
  paymentLabelActive: { color: C.black },
  paymentSub: { fontSize: 11, color: C.inkSoft, marginTop: 2 },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: C.black },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.black },
  codNote: {
    fontSize: 11,
    color: C.inkSoft,
    paddingHorizontal: 14,
    paddingBottom: 12,
    fontStyle: 'italic',
  },
  checkOutFormCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 16,
    marginTop: 8,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: C.black, marginBottom: 14 },
  formRow: { flexDirection: 'row', marginBottom: 12 },
  formRowFull: { marginBottom: 12 },
  formGroup: { flex: 1 },
  formGroupLeft: { marginRight: 12 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: C.ink,
    letterSpacing: 1,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: C.ink,
    backgroundColor: C.white,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  paymentDetails: {
    backgroundColor: 'rgba(239,230,216,0.4)',
    borderRadius: 2,
    padding: 14,
    marginBottom: 12,
  },
  paymentDetailsText: { fontSize: 13, color: C.ink, lineHeight: 20, marginBottom: 6 },
  paymentDetailsStrong: { fontWeight: '700', color: C.black },
  mobileSummaryCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    padding: 16,
  },
  orderItems: { marginBottom: 16, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  orderItemRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  orderThumb: { width: 40, height: 48, borderRadius: 2, backgroundColor: C.cream, marginRight: 10 },
  orderThumbFallback: {
    width: 40,
    height: 48,
    borderRadius: 2,
    backgroundColor: C.cream,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  orderThumbFallbackTxt: { fontSize: 10, fontWeight: '800', color: C.black },
  orderItemName: { flex: 1, fontSize: 12, fontWeight: '600', color: C.ink, marginRight: 10 },
  orderItemPrice: { fontSize: 12, fontWeight: '700', color: C.black },
  emptyContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    paddingBottom: 120,
  },
  emptyEmoji: { fontSize: 40, marginBottom: 16 },
  emptyTitle: { fontSize: 20, fontWeight: '800', color: C.black, marginBottom: 8 },
  emptySub: { fontSize: 14, color: C.inkSoft, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  shopBtn: {
    paddingHorizontal: 28,
    paddingVertical: 14,
    backgroundColor: C.black,
    borderRadius: 2,
  },
  shopBtnTxt: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: C.white },
  summary: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 24 : 16,
    backgroundColor: C.white,
  },
  freeShipHint: {
    fontSize: 11,
    fontWeight: '600',
    color: C.sageDeep,
    textAlign: 'center',
    marginBottom: 12,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 13, color: C.inkSoft },
  summaryValue: { fontSize: 13, fontWeight: '600', color: C.ink },
  totalRow: {
    marginTop: 4,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    marginBottom: 14,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: C.black },
  totalValue: { fontSize: 15, fontWeight: '800', color: C.black },
  checkoutBtn: {
    backgroundColor: C.black,
    borderRadius: 2,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 10,
  },
  checkoutBtnDisabled: { opacity: 0.65 },
  checkoutTxt: { fontSize: 12, fontWeight: '800', color: C.white, letterSpacing: 0.3 },
  continueBtn: { alignItems: 'center', paddingVertical: 8 },
  continueBtnTxt: { fontSize: 12, fontWeight: '700', color: C.black },
});
