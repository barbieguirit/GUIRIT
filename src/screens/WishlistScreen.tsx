// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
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
  Platform,
} from 'react-native';
import getImageSource from '../utils/images';
import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import { safeDeleteWishlistItem, formatError } from '../utils/firestoreSecure';
import { useDispatch, useSelector } from 'react-redux';
import { showAuth } from '../app/reducers/ui';
import { addToCart } from '../app/reducers/cart';
import { removeWishlistItem, setWishlist } from '../app/reducers/wishlist';
import { ROUTES } from '../utils';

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

const formatMoney = value => {
  const num = Number(value) || 0;
  return `$${num.toFixed(2)}`;
};

export default function WishlistScreen() {
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);
  const authData = useSelector(state => state.auth?.data ?? null);
  const isLoggedIn = useSelector(state => state.auth?.isLoggedIn ?? false);
  const items = useSelector(state => state.wishlist?.items ?? []);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState(null);

  console.log('[WishlistScreen] Rendering - isLoggedIn:', isLoggedIn, 'items:', items.length);

  const fbUser = auth().currentUser;
  const resolvedUser = authData?.user ?? authData ?? null;
  const isAuthenticated = isLoggedIn || !!fbUser || !!resolvedUser?.token || !!resolvedUser?.email;
  const userId =
    fbUser?.uid ||
    authData?.id ||
    authData?.user?.id ||
    authData?.uid ||
    null;

  useEffect(() => {
    if (!isAuthenticated) {
      dispatch(setWishlist([]));
      setLoading(false);
      return;
    }

    // Safety check: ensure userId is a valid string before Firestore query
    if (!userId || typeof userId !== 'string' || userId.length === 0) {
      console.warn('[WishlistScreen] Invalid userId:', userId, '- clearing wishlist');
      setSyncError('Unable to load wishlist. Please sign in again.');
      setLoading(false);
      return;
    }

    setLoading(true);
    const ref = firestore().collection('users').doc(userId).collection('wishlist');
    const unsubscribe = ref.onSnapshot(
      snapshot => {
        const nextItems = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        dispatch(setWishlist(nextItems));
        setSyncError(null);
        setLoading(false);
      },
      error => {
        const friendly = formatError(error);
        setSyncError(friendly.message || 'Unable to load wishlist.');
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [dispatch, isAuthenticated, userId]);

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

  const openProduct = item => {
    const product = {
      id: item.productId ?? item.id,
      name: item.name,
      price: item.price,
      image: item.image,
    };
    go(ROUTES.PRODUCT_DETAIL, { productId: product.id, product });
  };

  const removeItem = async itemId => {
    try {
      const res = await safeDeleteWishlistItem(itemId);
      if (!res.ok) {
        if (res.code === 'auth-required') {
          Alert.alert('Sign in required', res.message);
        } else {
          Alert.alert('Wishlist', res.message || 'Unable to remove item.');
        }
      } else {
        dispatch(removeWishlistItem(itemId));
      }
    } catch (error) {
      const friendly = formatError(error);
      Alert.alert('Wishlist', friendly.message);
    }
  };

  const moveToCart = async item => {
    dispatch(addToCart(
      {
        id: item.productId ?? item.id,
        name: item.name,
        price: item.price,
        image: item.image,
      },
      { qty: 1, size: item.size, color: item.color },
    ));
    await removeItem(item.id);
    navigation.navigate(ROUTES.CART);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={s.itemCard}
      activeOpacity={0.9}
      onPress={() => openProduct(item)}
    >
      <Image source={getImageSource(item.image)} style={s.itemImage} />
      <View style={s.itemInfo}>
        <Text style={s.itemName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={s.itemPrice}>{formatMoney(item.price)}</Text>
        <Text style={s.itemMeta}>
          {item.size || 'M'}{item.color ? ` · ${item.color}` : ''}
        </Text>
        <View style={s.actionRow}>
          <TouchableOpacity style={s.primaryBtn} onPress={() => moveToCart(item)}>
            <Text style={s.primaryBtnTxt}>Move to cart</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.linkBtn} onPress={() => removeItem(item.id)}>
            <Text style={s.linkTxt}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (!isAuthenticated) {
    return (
      <SafeAreaView style={s.root}>
        <StatusBar barStyle="dark-content" backgroundColor={C.white} />
        <View style={s.header}>
          <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
            <Text style={s.backTxt}>Back</Text>
          </TouchableOpacity>
          <Text style={s.headerTitle}>Wishlist</Text>
          <View style={{ width: 60 }} />
        </View>
        <View style={s.empty}>
          <Text style={s.emptyTitle}>Sign in required</Text>
          <Text style={s.emptySub}>Please sign in to use your wishlist.</Text>
          <TouchableOpacity style={s.primaryBtn} onPress={() => dispatch(showAuth(true))}>
            <Text style={s.primaryBtnTxt}>Go to login</Text>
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
        <Text style={s.headerTitle}>Wishlist</Text>
        <TouchableOpacity style={s.bagBtn} onPress={() => go(ROUTES.CART)}>
          <Text style={s.bagBtnTxt}>BAG</Text>
          {cartCount > 0 && (
            <View style={s.bagBadge}>
              <Text style={s.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {syncError ? <Text style={s.errorText}>{syncError}</Text> : null}
      {loading && items.length === 0 ? (
        <View style={s.empty}>
          <Text style={s.emptyTitle}>Loading wishlist...</Text>
          <Text style={s.emptySub}>Syncing your saved items.</Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={item => item.id}
          contentContainerStyle={s.listContent}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyTitle}>Your wishlist is empty</Text>
              <Text style={s.emptySub}>Save items to compare later.</Text>
              <TouchableOpacity style={s.primaryBtn} onPress={() => go(ROUTES.PRODUCTS)}>
                <Text style={s.primaryBtnTxt}>Browse products</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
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
  listContent: { padding: 16, paddingBottom: 24 },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: C.border,
    padding: 12,
    marginBottom: 12,
  },
  itemImage: { width: 78, height: 98, borderRadius: 10, backgroundColor: C.creamWarm },
  itemInfo: { flex: 1, marginLeft: 12 },
  itemName: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 4 },
  itemPrice: { fontSize: 13, color: C.inkSoft, marginBottom: 4 },
  itemMeta: { fontSize: 12, color: C.inkSoft, marginBottom: 10 },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  primaryBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: C.sage,
  },
  primaryBtnTxt: { color: C.white, fontWeight: '700', fontSize: 12 },
  linkBtn: { marginLeft: 12 },
  linkTxt: { color: C.blush, fontWeight: '600', fontSize: 12 },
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
  emptySub: { fontSize: 13, color: C.inkSoft, marginBottom: 12, textAlign: 'center' },
  errorText: { color: C.blush, paddingHorizontal: 16, paddingTop: 8 },
});

