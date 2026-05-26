// @ts-nocheck

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  SafeAreaView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSelector } from 'react-redux';
import { ROUTES } from '../utils';
import { extractProductsList, fetchProductsCatalog, resolveApiAssetUrl } from '../app/api/auth';
import getImageSource from '../utils/images';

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

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&q=80';

function normalizeCategory(value) {
  if (value && typeof value === 'object') {
    return normalizeCategory(value.name || value.title || value.slug || value.id);
  }

  const normalized = String(value || 'all').trim().toLowerCase();
  const map = {
    dresses: 'dress',
    dress: 'dress',
    tops: 'top',
    top: 'top',
    bottoms: 'bottom',
    bottom: 'bottom',
    pants: 'bottom',
    skirt: 'bottom',
    skirts: 'bottom',
    sets: 'set',
    set: 'set',
    'co-ord set': 'set',
    'co-ord sets': 'set',
    jackets: 'jacket',
    jacket: 'jacket',
  };

  return map[normalized] || normalized;
}

function normalizeProduct(raw) {
  if (!raw) return null;
  const tags = Array.isArray(raw.tags) ? raw.tags : [];
  const tagValue = String(raw.tag || raw.tag_name || raw.status || raw.collection || tags[0] || '').trim();
  const name = raw.name || raw.title || raw.product_name || raw.productName || 'Product';
  const price = Number(raw.price ?? raw.amount ?? raw.salePrice ?? raw.selling_price ?? raw.sellingPrice ?? raw.regular_price ?? 0) || 0;
  const imageSource = raw.image || raw.imageUrl || raw.image_url || raw.imagePath || raw.image_path || raw.photoURL || raw.thumbnail || raw.thumbnail_url || raw.cover_image || raw.coverImage || raw.picture;

  return {
    id: String(raw.id ?? raw.productId ?? raw._id ?? name),
    name,
    price,
    category: normalizeCategory(raw.category || raw.category_name || raw.categoryName || raw.type || raw.collection),
    tag: tagValue,
    image: resolveApiAssetUrl(imageSource) || PLACEHOLDER_IMAGE,
    description: raw.description || raw.short_description || raw.shortDescription || '',
    stock: Number(raw.stock ?? raw.quantity ?? raw.qty ?? 0) || 0,
  };
}

function normalizeProductsResponse(data) {
  const rawList = extractProductsList(data);

  return rawList.map(normalizeProduct).filter(Boolean);
}

const TRENDING = ['dress', 'top', 'bottom', 'set', 'jacket'];
const formatMoney = value => {
  const num = Number(value) || 0;
  return `₱${num.toLocaleString()}`;
};

export default function SearchScreen() {
  const navigation = useNavigation();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);
  const [query, setQuery] = useState('');
  const [catalog, setCatalog] = useState([]);

  const loadCatalog = React.useCallback(async () => {
    try {
      const { response, data } = await fetchProductsCatalog();
      if (response.ok) {
        const nextCatalog = normalizeProductsResponse(data);
        if (nextCatalog.length > 0) {
          setCatalog(nextCatalog);
          return;
        }
      }
    } catch (error) {
      console.warn('[SearchScreen] Failed to load products:', error.message);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadCatalog();
      const timer = setInterval(() => loadCatalog(), 15000);
      return () => clearInterval(timer);
    }, [loadCatalog]),
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return catalog.filter(item => {
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        (item.tag ?? '').toLowerCase().includes(q)
      );
    });
  }, [query, catalog]);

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

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />
      <View style={s.header}>
        <TouchableOpacity style={s.backBtn} onPress={() => navigation.goBack()}>
          <Text style={s.backTxt}>Back</Text>
        </TouchableOpacity>
        <Text style={s.headerTitle}>Search</Text>
        <TouchableOpacity style={s.bagBtn} onPress={() => go(ROUTES.CART)}>
          <Text style={s.bagBtnTxt}>BAG</Text>
          {cartCount > 0 && (
            <View style={s.bagBadge}>
              <Text style={s.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={s.searchBar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search products or categories"
          placeholderTextColor={C.inkSoft}
          style={s.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity style={s.clearBtn} onPress={() => setQuery('')}>
            <Text style={s.clearTxt}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {query.trim().length === 0 ? (
        <View style={s.section}>
          <Text style={s.sectionTitle}>Trending</Text>
          <View style={s.chipRow}>
            {TRENDING.map(item => (
              <TouchableOpacity
                key={item}
                style={s.chip}
                onPress={() => setQuery(item)}
                activeOpacity={0.8}
              >
                <Text style={s.chipTxt}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={s.hint}>Start typing to see results.</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={item => item.id}
          contentContainerStyle={s.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={s.resultCard}
              onPress={() => go(ROUTES.PRODUCT_DETAIL, { product: item, productId: item.id })}
              activeOpacity={0.9}
            >
              <Image source={getImageSource(item.image)} style={s.resultImage} />
              <View style={s.resultInfo}>
                <Text style={s.resultName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={s.resultMeta}>{item.category}</Text>
                <Text style={s.resultPrice}>{formatMoney(item.price)}</Text>
              </View>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Text style={s.emptyTitle}>No results</Text>
              <Text style={s.emptySub}>Try a different keyword.</Text>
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
  searchBar: {
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: { flex: 1, color: C.ink, fontSize: 14, paddingVertical: 4 },
  clearBtn: { marginLeft: 8 },
  clearTxt: { color: C.blush, fontWeight: '600' },
  section: { paddingHorizontal: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 10 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    marginRight: 8,
    marginBottom: 8,
  },
  chipTxt: { color: C.ink, fontSize: 12, fontWeight: '600' },
  hint: { color: C.inkSoft, marginTop: 8, fontSize: 12 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  resultCard: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: C.border,
    padding: 10,
    marginBottom: 12,
  },
  resultImage: { width: 76, height: 96, borderRadius: 10, backgroundColor: C.creamWarm },
  resultInfo: { flex: 1, marginLeft: 12, justifyContent: 'center' },
  resultName: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 4 },
  resultMeta: { fontSize: 12, color: C.inkSoft, marginBottom: 6 },
  resultPrice: { fontSize: 13, color: C.ink, fontWeight: '600' },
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
  emptySub: { fontSize: 13, color: C.inkSoft, textAlign: 'center' },
});

