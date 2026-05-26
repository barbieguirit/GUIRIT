// @ts-nocheck

import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Image,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import getImageSource from '../utils/images';
import auth from '@react-native-firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestJsonWithFallback } from '../app/api/auth';
import { safeWriteWishlistItem, formatError } from '../utils/firestoreSecure';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../utils';
import { addToCart } from '../app/reducers/cart';
import { addWishlistItem } from '../app/reducers/wishlist';
import { userLogout } from '../app/reducers/auth';
import { showAuth } from '../app/reducers/ui';

const C = {
  cream: '#F9F4EE',
  creamWarm: '#EFE6D8',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  blush: '#C4A0A0',
  sage: '#8FAF8C',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
};

const SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const COLORS = [
  { id: 'sand', label: 'Sand', value: '#D6C4B2' },
  { id: 'coal', label: 'Coal', value: '#4A3A3A' },
  { id: 'sage', label: 'Sage', value: '#8FAF8C' },
];

const formatMoney = value => {
  const num = Number(value) || 0;
  return `₱${num.toLocaleString()}`;
};

export default function ProductDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);
  const authData = useSelector(state => state.auth?.data ?? null);
  const isLoggedIn = useSelector(state => state.auth?.isLoggedIn ?? false);

  const product = route.params?.product;
  const [size, setSize] = useState('M');
  const [color, setColor] = useState('sand');
  const [buying, setBuying] = useState(false);
  const [savingWish, setSavingWish] = useState(false);

  const description = useMemo(
    () =>
      product?.description ||
      product?.shortDescription ||
      'A beautiful piece from our curated collection.',
    [product],
  );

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

  const handleSaveWishlist = async () => {
    if (!product || savingWish) return;
    if (!isLoggedIn) {
      Alert.alert('Sign in required', 'Please sign in to save items.');
      return;
    }

    setSavingWish(true);
    try {
      const payload = {
        productId: product.id ?? product.name,
        name: product.name ?? 'Product',
        price: Number(product.price) || 0,
        image: product.image ?? null,
        size,
        color,
      };

      const res = await safeWriteWishlistItem(payload);
      if (!res.ok) {
        if (res.code === 'auth-required') {
          Alert.alert('Sign in required', res.message);
        } else {
          Alert.alert('Wishlist', res.message || 'Unable to save item.');
        }
      } else {
        const docId = payload.productId || String(Date.now());
        dispatch(addWishlistItem({ id: docId, ...payload }));
        Alert.alert('Saved', 'Added to your wishlist.');
      }
    } catch (error) {
      const friendly = formatError(error);
      Alert.alert('Wishlist', friendly.message);
    } finally {
      setSavingWish(false);
    }
  };

  const handleBuyNow = async () => {
    if (!product || buying) return;
    setBuying(true);
    try {
      const token =
        authData?.token ??
        authData?.access_token ??
        authData?.jwt ??
        (await AsyncStorage.getItem('token')) ??
        null;

      if (!token) {
        Alert.alert('Session expired', 'Please sign in again to continue.');
        return;
      }

      const orderItems = [
        {
          productId: product.id ?? null,
          name: product.name ?? 'Product',
          price: Number(product.price) || 0,
          qty: 1,
          size,
          color,
        },
      ];

      const { response, data, url } = await requestJsonWithFallback('/api/mobile/orders', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items: orderItems }),
      });

      console.log('[ProductDetailScreen] Buy now URL:', url);
      console.log('[ProductDetailScreen] Buy now response:', response.status, data);

      const expiredJwt =
        response.status === 401 ||
        /expired jwt token|token expired|jwt expired|token is invalid|unauthorized/i.test(
          `${data?.message || data?.error || data?.raw || ''}`,
        );

      if (expiredJwt) {
        await AsyncStorage.removeItem('token');
        dispatch(userLogout());
        dispatch(showAuth(true));
        Alert.alert('Session expired', 'Please sign in again to continue checkout.');
        return;
      }

      if (!response.ok) {
        const msg = data?.message || data?.error || (typeof data?.raw === 'string' ? data.raw.slice(0, 200) : null) || `Server error (${response.status})`;
        Alert.alert('Order failed', msg);
      } else {
        const latestOrder = {
          id: data?.id || `ORD-${Date.now().toString().slice(-6)}`,
          date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
          items: orderItems,
          itemCount: 1,
          total: Number(data?.total) || Number(product.price) || 0,
          status: data?.status || 'Preparing',
          tone: data?.tone || 'preparing',
          eta: data?.eta || 'Estimated delivery in 3–5 business days',
          preview: product.name || 'Product',
        };

        await AsyncStorage.setItem('latest_orders', JSON.stringify([latestOrder]));
        go(ROUTES.ORDER_SUCCESS, {
          orderId: data?.id,
          itemCount: 1,
          total: Number(data?.total) || Number(product.price) || 0,
          items: orderItems,
        });
      }
    } catch (error) {
      const friendly = formatError(error);
      Alert.alert('Order failed', friendly.message);
    } finally {
      setBuying(false);
    }
  };

  if (!product) {
    return (
      <SafeAreaView style={s.root}>
        <StatusBar barStyle="dark-content" backgroundColor={C.white} />
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
            <Text style={s.backTxt}>Back</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Product</Text>
          <View style={{ width: 48 }} />
        </View>
        <View style={s.empty}>
          <Text style={s.emptyTitle}>Product not found</Text>
          <Text style={s.emptySub}>Return to the catalog to keep browsing.</Text>
          <TouchableOpacity style={s.primaryBtn} onPress={() => go(ROUTES.PRODUCTS)}>
            <Text style={s.primaryBtnTxt}>Back to shop</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <Text style={s.backTxt}>Back</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Product</Text>
        <TouchableOpacity style={s.bagBtn} onPress={() => go(ROUTES.CART)}>
          <Text style={s.bagBtnTxt}>BAG</Text>
          {cartCount > 0 && (
            <View style={s.bagBadge}>
              <Text style={s.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Image source={getImageSource(product.image)} style={s.heroImage} />
        <View style={s.titleRow}>
          <Text style={s.title} numberOfLines={2}>
            {product.name}
          </Text>
          <Text style={s.price}>{formatMoney(product.price)}</Text>
        </View>
        <Text style={s.subtitle}>{description}</Text>

        <Text style={s.sectionTitle}>Size</Text>
        <View style={s.optionRow}>
          {SIZES.map(option => (
            <TouchableOpacity
              key={option}
              style={[s.optionChip, size === option && s.optionChipActive]}
              onPress={() => setSize(option)}
            >
              <Text style={[s.optionTxt, size === option && s.optionTxtActive]}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.sectionTitle}>Color</Text>
        <View style={s.optionRow}>
          {COLORS.map(option => (
            <TouchableOpacity
              key={option.id}
              style={[s.colorChip, color === option.id && s.colorChipActive]}
              onPress={() => setColor(option.id)}
            >
              <View style={[s.colorSwatch, { backgroundColor: option.value }]} />
              <Text style={[s.colorTxt, color === option.id && s.colorTxtActive]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.actionRow}>
          <TouchableOpacity
            style={s.secondaryBtn}
            onPress={() => {
              dispatch(addToCart(product, { size, color, qty: 1 }));
              Alert.alert('Added to cart', `${product.name} added to your cart.`);
            }}
          >
            <Text style={s.secondaryBtnTxt}>Add to cart</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.primaryBtn, buying && s.primaryBtnDisabled]}
            onPress={handleBuyNow}
            disabled={buying}
          >
            {buying ? (
              <ActivityIndicator size="small" color={C.white} />
            ) : (
              <Text style={s.primaryBtnTxt}>Buy now</Text>
            )}
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[s.saveBtn, savingWish && s.saveBtnDisabled]}
          onPress={handleSaveWishlist}
          disabled={savingWish}
        >
          <Text style={s.saveBtnTxt}>{savingWish ? 'Saving...' : 'Save to wishlist'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.cream },
  header: {
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 12) + 8 : 12,
    paddingBottom: 12,
    backgroundColor: C.white,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
  },
  backTxt: { color: C.ink, fontWeight: '600' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: C.ink },
  bagBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    position: 'relative',
  },
  bagBtnTxt: { fontSize: 12, fontWeight: '800', color: C.ink, letterSpacing: 0.4 },
  bagBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: C.blush,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  bagBadgeTxt: { color: C.white, fontSize: 10, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 30 },
  heroImage: { width: '100%', height: 320, borderRadius: 16, marginBottom: 16 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: C.ink, marginRight: 10 },
  price: { fontSize: 18, fontWeight: '700', color: C.ink },
  subtitle: { marginTop: 8, color: C.inkSoft, lineHeight: 20 },
  sectionTitle: { marginTop: 18, marginBottom: 10, fontSize: 14, fontWeight: '700', color: C.ink },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap' },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    marginRight: 8,
    marginBottom: 8,
  },
  optionChipActive: { backgroundColor: C.creamWarm, borderColor: C.blush },
  optionTxt: { color: C.ink, fontWeight: '600' },
  optionTxtActive: { color: C.ink },
  colorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    marginRight: 8,
    marginBottom: 8,
  },
  colorChipActive: { borderColor: C.sage },
  colorSwatch: { width: 16, height: 16, borderRadius: 8, marginRight: 8 },
  colorTxt: { color: C.ink, fontWeight: '600' },
  colorTxtActive: { color: C.ink },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 20 },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    alignItems: 'center',
  },
  secondaryBtnTxt: { color: C.ink, fontWeight: '700' },
  primaryBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: C.sage,
    alignItems: 'center',
  },
  primaryBtnDisabled: { opacity: 0.6 },
  primaryBtnTxt: { color: C.white, fontWeight: '700' },
  saveBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    alignItems: 'center',
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnTxt: { color: C.ink, fontWeight: '700' },
  empty: {
    marginTop: 40,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: C.border,
    padding: 16,
    alignItems: 'center',
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.ink, marginBottom: 6 },
  emptySub: { fontSize: 13, color: C.inkSoft, textAlign: 'center', marginBottom: 12 },
});

