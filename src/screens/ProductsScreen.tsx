// @ts-nocheck

import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Dimensions,
  FlatList,
  Image,
  SafeAreaView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { ROUTES } from '../utils';
import { addToCart } from '../app/reducers/cart';
import { extractProductsList, fetchProductsCatalog, resolveApiAssetUrl } from '../app/api/auth';
import getImageSource from '../utils/images';

const { width: SCREEN_W } = Dimensions.get('window');
const GRID_GAP = 12;
const GRID_PAD = 16;
const CARD_W = (SCREEN_W - GRID_PAD * 2 - GRID_GAP) / 2;

const C = {
  black: '#0D0D0D',
  ink: '#3A3232',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  blush: '#C4A0A0',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
};

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'dress', label: 'Dresses' },
  { id: 'top', label: 'Tops' },
  { id: 'bottom', label: 'Bottoms' },
  { id: 'set', label: 'Co-ord Sets' },
  { id: 'jacket', label: 'Jackets' },
  { id: 'sale', label: 'Sale' },
];

const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: Low' },
  { id: 'price-desc', label: 'Price: High' },
  { id: 'new', label: 'Newest' },
];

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
  const categoryValue = normalizeCategory(raw.category || raw.category_name || raw.categoryName || raw.type || raw.collection);
  const name = raw.name || raw.title || raw.product_name || raw.productName || 'Product';
  const price = Number(raw.price ?? raw.amount ?? raw.salePrice ?? raw.selling_price ?? raw.sellingPrice ?? raw.regular_price ?? 0) || 0;
  const imageSource = raw.image || raw.imageUrl || raw.image_url || raw.imagePath || raw.image_path || raw.photoURL || raw.thumbnail || raw.thumbnail_url || raw.cover_image || raw.coverImage || raw.picture;

  return {
    id: String(raw.id ?? raw.productId ?? raw._id ?? name),
    name,
    price,
    category: categoryValue,
    tag: tagValue,
    image: resolveApiAssetUrl(imageSource) || PLACEHOLDER_IMAGE,
    isNew: !!(raw.isNew ?? /new/i.test(tagValue)),
    onSale: !!(raw.onSale ?? /sale/i.test(tagValue)),
    description: raw.description || raw.short_description || raw.shortDescription || '',
    stock: Number(raw.stock ?? raw.quantity ?? raw.qty ?? 0) || 0,
  };
}

function normalizeProductsResponse(data) {
  const rawList = extractProductsList(data);

  return rawList.map(normalizeProduct).filter(Boolean);
}

const TITLE_MAP = {
  all: 'All Products',
  dress: 'Dresses',
  top: 'Tops',
  bottom: 'Bottoms',
  set: 'Co-ord Sets',
  jacket: 'Jackets',
  sale: 'Sale',
  new: 'New Arrivals',
  bestsellers: 'Best Sellers',
  spring: 'Spring Collection',
  trending: 'Trending',
  editorial: 'Editorial',
};

function sortProducts(list, sortId) {
  const copy = [...list];
  switch (sortId) {
    case 'price-asc':
      return copy.sort((a, b) => a.price - b.price);
    case 'price-desc':
      return copy.sort((a, b) => b.price - a.price);
    case 'new':
      return copy.sort((a, b) => Number(b.isNew) - Number(a.isNew));
    default:
      return copy;
  }
}

export default function ProductsScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const dispatch = useDispatch();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);
  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const paramCategory = route.params?.category;
  const paramFilter = route.params?.filter;
  const paramCollection = route.params?.collection;

  const initialFilter = useMemo(() => {
    if (paramCategory) return paramCategory;
    if (paramFilter === 'new') return 'all';
    if (paramFilter === 'sale' || paramCollection === 'sale') return 'sale';
    return 'all';
  }, [paramCategory, paramFilter, paramCollection]);

  const [activeFilter, setActiveFilter] = useState(initialFilter);
  const [sortId, setSortId] = useState(paramFilter === 'new' ? 'new' : 'featured');
  const [sortOpen, setSortOpen] = useState(false);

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
      console.warn('[ProductsScreen] Failed to load products:', error.message);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      setLoadingCatalog(true);
      loadCatalog();
      const timer = setInterval(() => {
        loadCatalog();
      }, 15000);

      return () => clearInterval(timer);
    }, [loadCatalog]),
  );

  const screenTitle = useMemo(() => {
    if (paramCollection && TITLE_MAP[paramCollection]) return TITLE_MAP[paramCollection];
    if (paramFilter && TITLE_MAP[paramFilter]) return TITLE_MAP[paramFilter];
    return TITLE_MAP[activeFilter] || 'Shop';
  }, [activeFilter, paramCollection, paramFilter]);

  const filtered = useMemo(() => {
    let list = catalog;
    if (activeFilter === 'sale') {
      list = list.filter(p => p.onSale || p.tag === 'Sale');
    } else if (activeFilter !== 'all') {
      list = list.filter(p => p.category === activeFilter);
    }
    if (paramFilter === 'new') list = list.filter(p => p.isNew);
    if (paramFilter === 'bestsellers') list = list.filter(p => p.tag === 'Best' || p.tag === 'Hot');
    if (paramCollection === 'spring') list = list.filter(p => ['dress', 'top', 'set'].includes(p.category));
    return sortProducts(list, sortId);
  }, [activeFilter, sortId, paramFilter, paramCollection, catalog]);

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

  const openProduct = product => {
    go(ROUTES.PRODUCT_DETAIL || ROUTES.PRODUCTS, { productId: product.id, product });
  };

  const handleQuickAdd = product => {
    Alert.alert(product.name, `₱${Number(product.price).toLocaleString()}`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'View', onPress: () => openProduct(product) },
      {
        text: 'Add to bag',
        onPress: () => {
          dispatch(addToCart(product, { qty: 1 }));
          Alert.alert('Added', `${product.name} added to your bag.`);
        },
      },
    ]);
  };

  const activeSortLabel = SORT_OPTIONS.find(o => o.id === sortId)?.label ?? 'Featured';

  const renderProduct = ({ item }) => (
    <TouchableOpacity style={st.card} activeOpacity={0.9} onPress={() => openProduct(item)}>
      <View style={st.imageWrap}>
        <Image source={getImageSource(item.image)} style={st.image} resizeMode="cover" />
        {item.tag ? (
          <View style={st.tagPill}>
            <Text style={st.tagText}>{item.tag.toUpperCase()}</Text>
          </View>
        ) : null}
        <TouchableOpacity
          style={st.addBtn}
          onPress={() => handleQuickAdd(item)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={st.addBtnTxt}>+</Text>
        </TouchableOpacity>
      </View>
      <Text style={st.name} numberOfLines={2}>
        {item.name}
      </Text>
      <Text style={st.price}>₱{Number(item.price).toLocaleString()}</Text>
    </TouchableOpacity>
  );

  const ListHeader = (
    <>
      <ScrollFilters
        filters={FILTERS}
        active={activeFilter}
        onSelect={setActiveFilter}
      />
      <View style={st.resultRow}>
        <Text style={st.resultCount}>{filtered.length} items</Text>
        <TouchableOpacity style={st.sortBtn} onPress={() => setSortOpen(v => !v)}>
          <Text style={st.sortBtnTxt}>{activeSortLabel} ▾</Text>
        </TouchableOpacity>
      </View>
      {sortOpen && (
        <View style={st.sortMenu}>
          {SORT_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.id}
              style={[st.sortOption, sortId === opt.id && st.sortOptionActive]}
              onPress={() => {
                setSortId(opt.id);
                setSortOpen(false);
              }}
            >
              <Text style={[st.sortOptionTxt, sortId === opt.id && st.sortOptionTxtActive]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </>
  );

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={st.header}>
        <TouchableOpacity style={st.backBtn} onPress={() => navigation.goBack()} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Text style={st.backTxt}>←</Text>
        </TouchableOpacity>
        <Text style={st.headerTitle} numberOfLines={1}>
          {screenTitle}
        </Text>
        <TouchableOpacity style={st.bagBtn} onPress={() => go(ROUTES.CART)}>
          <Text style={st.bagBtnTxt}>BAG</Text>
          {cartCount > 0 && (
            <View style={st.bagBadge}>
              <Text style={st.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={st.row}
        contentContainerStyle={st.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={renderProduct}
        ListHeaderComponent={loadingCatalog ? (
          <View style={st.loadingWrap}>
            <ActivityIndicator size="small" color={C.black} />
            <Text style={st.loadingTxt}>Loading products from the dashboard...</Text>
          </View>
        ) : ListHeader}
        ListEmptyComponent={
          <View style={st.empty}>
            <Text style={st.emptyTitle}>No items found</Text>
            <Text style={st.emptySub}>Try another category or filter.</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function ScrollFilters({ filters, active, onSelect }) {
  return (
    <FlatList
      horizontal
      data={filters}
      keyExtractor={item => item.id}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={st.filterScroll}
      renderItem={({ item }) => {
        const isActive = item.id === active;
        return (
          <TouchableOpacity
            style={[st.filterChip, isActive && st.filterChipActive]}
            onPress={() => onSelect(item.id)}
            activeOpacity={0.8}
          >
            <Text style={[st.filterLabel, isActive && st.filterLabelActive]}>{item.label}</Text>
          </TouchableOpacity>
        );
      }}
    />
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 12) + 8 : 12,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  backTxt: { fontSize: 22, color: C.black },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
    color: C.black,
    marginHorizontal: 8,
  },
  bagBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: C.black,
    borderRadius: 2,
    position: 'relative',
  },
  bagBtnTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 1, color: C.white },
  bagBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: C.blush,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bagBadgeTxt: { fontSize: 9, fontWeight: '800', color: C.white },

  listContent: { paddingHorizontal: GRID_PAD, paddingBottom: 24 },
  row: { gap: GRID_GAP, marginBottom: GRID_GAP },
  loadingWrap: { paddingVertical: 16, alignItems: 'center', justifyContent: 'center' },
  loadingTxt: { marginTop: 8, fontSize: 12, color: C.inkSoft, fontWeight: '600' },
  filterScroll: { paddingVertical: 14, gap: 8, paddingRight: 16 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    marginRight: 8,
    backgroundColor: C.white,
  },
  filterChipActive: { backgroundColor: C.black, borderColor: C.black },
  filterLabel: { fontSize: 12, fontWeight: '600', color: C.ink },
  filterLabelActive: { color: C.white },

  resultRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  resultCount: { fontSize: 12, color: C.inkSoft, fontWeight: '500' },
  sortBtn: { paddingVertical: 4, paddingHorizontal: 2 },
  sortBtnTxt: { fontSize: 12, fontWeight: '700', color: C.black },
  sortMenu: {
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  sortOption: { paddingVertical: 12, paddingHorizontal: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.border },
  sortOptionActive: { backgroundColor: C.cream },
  sortOptionTxt: { fontSize: 13, color: C.ink },
  sortOptionTxtActive: { fontWeight: '800', color: C.black },

  card: { width: CARD_W },
  imageWrap: {
    width: CARD_W,
    height: CARD_W * 1.25,
    backgroundColor: C.cream,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  tagPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: C.white,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  tagText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5, color: C.black },
  addBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
  },
  addBtnTxt: { fontSize: 18, fontWeight: '300', color: C.black, marginTop: -2 },
  name: { fontSize: 12, fontWeight: '600', color: C.ink, lineHeight: 16, marginBottom: 2 },
  price: { fontSize: 12, fontWeight: '700', color: C.black },

  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: C.ink, marginBottom: 6 },
  emptySub: { fontSize: 13, color: C.inkSoft },
});

