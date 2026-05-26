// @ts-nocheck

import { useFocusEffect, useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { addToCart } from '../app/reducers/cart';
import { extractProductsList, fetchProductsCatalog, resolveApiAssetUrl } from '../app/api/auth';
import { notificationService } from '../utils/notifications';
import { wsService } from '../utils/websocket';
import getImageSource from '../utils/images';
import { ROUTES } from '../utils';

const { width: SCREEN_W } = Dimensions.get('window');

type AnyRecord = Record<string, any>;

type ProductItem = {
  id: string;
  name: string;
  price: number;
  tag: string;
  image: string;
  category: string;
  isNew: boolean;
  onSale: boolean;
  description: string;
  stock: number;
};

type NotificationItem = {
  id: string;
  emoji: string;
  text: string;
  time: string;
  unread: boolean;
  title?: string;
  body?: string;
  data?: AnyRecord;
};

type NavTab = {
  label: string;
  emoji: string;
  route: string;
  isBag?: boolean;
};

type ProductLike = AnyRecord;

// ─── THEME ────────────────────────────────────────────────────────────────────
const C = {
  blush: '#C4A0A0',
  sage: '#8FAF8C',
  sageDeep: '#5C7A5A',
  ink: '#3A3232',
  inkMid: '#4A3A3A',
  inkSoft: '#7A6F6F',
  cream: '#F9F4EE',
  creamWarm: '#EFE6D8',
  gold: '#C9A96E',
  dark: '#1A1414',
  white: '#FFFFFF',
  border: 'rgba(58,50,50,0.08)',
  black: '#0D0D0D',
};

const HERO_SLIDES = [
  {
    id: '1',
    tag: 'NEW IN',
    title: 'Spring\nCollection',
    sub: 'Light layers · Soft tones',
    cta: 'Shop now',
    image: 'hero2.jpg',
    image_url: 'assets/products/hero2.jpg',
    route: ROUTES.PRODUCTS,
    params: { collection: 'spring' },
  },
  {
    id: '2',
    tag: 'SALE',
    title: 'Up to 30%\nOff',
    sub: 'Selected dresses & tops',
    cta: 'View sale',
    image: 'hero1.jpg',
    image_url: 'assets/products/hero1.jpg',
    route: ROUTES.PRODUCTS,
    params: { collection: 'sale' },
  },
  {
    id: '3',
    tag: 'TRENDING',
    title: 'Editorial\nEssentials',
    sub: 'Curated looks for every day',
    cta: 'Explore',
    image: 'hero3.jpg',
    image_url: 'assets/products/hero3.jpg',
    route: ROUTES.PRODUCTS,
    params: { collection: 'trending' },
  },
];

const CATEGORIES: Array<{ id: string; label: string; emoji: string; route: string; params: { category: string } }> = [
  { id: 'dress', label: 'Dresses', route: ROUTES.PRODUCTS, params: { category: 'dress' } },
  { id: 'top', label: 'Tops', route: ROUTES.PRODUCTS, params: { category: 'top' } },
  { id: 'bottom', label: 'Bottoms', route: ROUTES.PRODUCTS, params: { category: 'bottom' } },
  { id: 'set', label: 'Outerwear', route: ROUTES.PRODUCTS, params: { category: 'set' } },
];

const PLACEHOLDER_IMAGE = 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=800&q=80';

function normalizeCategory(value: any): string {
  if (value && typeof value === 'object') {
    return normalizeCategory(value.name || value.title || value.slug || value.id);
  }

  const normalized = String(value || 'all').trim().toLowerCase();
  const map: Record<string, string> = {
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

function normalizeProduct(raw: ProductLike): ProductItem | null {
  if (!raw) return null;

  const tags = Array.isArray(raw.tags) ? raw.tags : [];
  const tagValue = String(raw.tag || raw.tag_name || raw.status || raw.collection || tags[0] || '').trim();
  const name = raw.name || raw.title || raw.product_name || raw.productName || 'Product';
  const price = Number(raw.price ?? raw.amount ?? raw.salePrice ?? raw.selling_price ?? raw.sellingPrice ?? raw.regular_price ?? 0) || 0;
  const imageSource = raw.image || raw.imageUrl || raw.image_url || raw.imagePath || raw.image_path || raw.photoURL || raw.thumbnail || raw.thumbnail_url || raw.cover_image || raw.coverImage || raw.picture;

  let finalImage = PLACEHOLDER_IMAGE;
  if (imageSource) {
    const s = String(imageSource).trim();
    if (/^https?:\/\//i.test(s) || s.startsWith('/') || s.includes('/')) {
      finalImage = resolveApiAssetUrl(s) || s;
    } else {
      finalImage = s;
    }
  }

  return {
    id: String(raw.id ?? raw.productId ?? raw._id ?? name),
    name,
    price,
    tag: tagValue,
    image: finalImage || PLACEHOLDER_IMAGE,
    category: normalizeCategory(raw.category || raw.category_name || raw.categoryName || raw.type || raw.collection),
    isNew: !!(raw.isNew ?? /new/i.test(tagValue)),
    onSale: !!(raw.onSale ?? /sale/i.test(tagValue)),
    description: raw.description || raw.short_description || raw.shortDescription || '',
    stock: Number(raw.stock ?? raw.quantity ?? raw.qty ?? 0) || 0,
  };
}

function normalizeProductsResponse(data: any): ProductItem[] {
  const rawList = extractProductsList(data) as ProductLike[];
  return rawList.map(normalizeProduct).filter(Boolean) as ProductItem[];
}

const EDITORIAL = {
  title: 'Shop the look',
  sub: 'Minimal layers · Neutral palette',
  image: 'hero4.jpg',
  image_url: 'assets/products/hero4.jpg',
  route: ROUTES.PRODUCTS,
  params: { collection: 'editorial' },
};

const NAV_TABS: NavTab[] = [
  { label: 'Home', emoji: '⌂', route: ROUTES.HOME },
  { label: 'Shop', emoji: '☰', route: ROUTES.CATEGORIES },
  { label: 'Bag', emoji: '🛍', route: ROUTES.CART, isBag: true },
  { label: 'Saved', emoji: '♡', route: ROUTES.WISHLIST },
  { label: 'You', emoji: '👤', route: ROUTES.PROFILE },
];

const TOP_INSET = StatusBar.currentHeight || 0;
const HERO_W = SCREEN_W - 32;
const PRODUCT_CARD_W = 148;

function NavIcon({ tab, active }: { tab: NavTab; active: boolean }) {
  if (tab.label === 'Bag') {
    return (
      <View style={st.navBagIconWrap}>
        <View style={st.navBagHandle} />
        <View style={[st.navBagIconBody, active && st.navBagIconBodyActive]} />
      </View>
    );
  }

  if (tab.label === 'You') {
    return (
      <View style={st.navUserIconWrap}>
        <View style={st.navUserHead} />
        <View style={st.navUserBody} />
      </View>
    );
  }

  return <Text style={[st.navEmoji, active && st.navEmojiActive]}>{tab.emoji}</Text>;
}

function CatalogCard({ item, onPress, onQuickAdd }: { item: ProductItem; onPress: () => void; onQuickAdd: () => void }) {
  return (
    <TouchableOpacity style={st.productCard} activeOpacity={0.9} onPress={onPress}>
      <View style={st.productImageWrap}>
        <Image source={getImageSource(item.image)} style={st.productImage} resizeMode="cover" />
        {item.tag ? (
          <View style={st.productTagPill}>
            <Text style={st.productTagText}>{item.tag.toUpperCase()}</Text>
          </View>
        ) : null}
        <TouchableOpacity
          style={st.quickAddBtn}
          onPress={onQuickAdd}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={st.quickAddTxt}>+</Text>
        </TouchableOpacity>
      </View>
      <Text style={st.productName} numberOfLines={1}>
        {item.name}
      </Text>
      <Text style={st.productPrice}>₱{Number(item.price).toLocaleString()}</Text>
    </TouchableOpacity>
  );
}

function LiveCatalogSections({
  isLoggedIn,
  go,
  openProduct,
  handleQuickAdd,
}: {
  isLoggedIn: boolean;
  go: (route: string, params?: AnyRecord) => void;
  openProduct: (product: ProductItem) => void;
  handleQuickAdd: (product: ProductItem) => void;
}) {
  const [catalog, setCatalog] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      let active = true;

      const loadCatalog = async () => {
        try {
          const { response, data } = await fetchProductsCatalog();
          if (!active) return;

          if (response.ok) {
            const nextCatalog = normalizeProductsResponse(data);
            if (nextCatalog.length > 0) {
              setCatalog(nextCatalog);
            }
          }
        } catch (error: any) {
          console.warn('[HomeScreen] Failed to load products:', error.message);
        } finally {
          if (active) setLoading(false);
        }
      };

      loadCatalog();

      const timer = setInterval(loadCatalog, 15000);

      return () => {
        active = false;
        clearInterval(timer);
      };
    }, []),
  );

  const newArrivals = catalog.filter(item => item.isNew || /new/i.test(item.tag || '')).slice(0, 4);
  const bestSellers = catalog.filter(item => /best|hot/i.test(item.tag || '')).slice(0, 4);
  const featuredArrivals = newArrivals.length > 0 ? newArrivals : catalog.slice(0, 4);
  const featuredBestSellers = bestSellers.length > 0 ? bestSellers : catalog.slice(0, 4);
  const allProducts = catalog.slice(0, 12);

  if (loading && catalog.length === 0) {
    return (
      <View style={st.emptyCatalog}>
        <Text style={st.emptyCatalogTitle}>Loading products…</Text>
      </View>
    );
  }

  if (!loading && catalog.length === 0) {
    return (
      <View style={st.emptyCatalog}>
        <Text style={st.emptyCatalogTitle}>No products found</Text>
        <Text style={st.emptyCatalogSub}>Add products in the backend dashboard, then reopen this screen.</Text>
      </View>
    );
  }

  return (
    <>
      <View style={st.sectionHead}>
        <Text style={st.sectionTitle}>New Arrivals</Text>
        <TouchableOpacity onPress={() => go(ROUTES.PRODUCTS, { filter: 'new' })}>
          <Text style={st.sectionLink}>View all</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={featuredArrivals}
        keyExtractor={item => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={st.railPadding}
        renderItem={({ item }) => (
          <CatalogCard
            item={item}
            onPress={() => openProduct(item)}
            onQuickAdd={() => handleQuickAdd(item)}
          />
        )}
      />

      <TouchableOpacity
        style={st.editorial}
        activeOpacity={0.92}
        onPress={() => go(EDITORIAL.route, EDITORIAL.params)}
      >
        <Image source={getImageSource(EDITORIAL.image)} style={st.editorialImage} />
        <View style={st.editorialOverlay} />
        <View style={st.editorialContent}>
          <Text style={st.editorialTag}>CURATED</Text>
          <Text style={st.editorialTitle}>{EDITORIAL.title}</Text>
          <Text style={st.editorialSub}>{EDITORIAL.sub}</Text>
          <Text style={st.editorialCta}>Shop collection →</Text>
        </View>
      </TouchableOpacity>

      <View style={st.sectionHead}>
        <Text style={st.sectionTitle}>Best Sellers</Text>
        <TouchableOpacity onPress={() => go(ROUTES.PRODUCTS, { filter: 'bestsellers' })}>
          <Text style={st.sectionLink}>View all</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={featuredBestSellers}
        keyExtractor={item => item.id}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={st.railPadding}
        renderItem={({ item }) => (
          <CatalogCard
            item={item}
            onPress={() => openProduct(item)}
            onQuickAdd={() => handleQuickAdd(item)}
          />
        )}
      />

      {isLoggedIn ? (
        <>
          <View style={st.sectionHead}>
            <Text style={st.sectionTitle}>All Products</Text>
            <TouchableOpacity onPress={() => go(ROUTES.PRODUCTS)}>
              <Text style={st.sectionLink}>View all</Text>
            </TouchableOpacity>
          </View>
          <View style={st.allGrid}>
            {allProducts.map(item => (
              <TouchableOpacity
                key={item.id}
                style={st.allProductCard}
                activeOpacity={0.9}
                onPress={() => openProduct(item)}
              >
                <View style={st.allProductImageWrap}>
                  <Image source={getImageSource(item.image)} style={st.allProductImage} resizeMode="cover" />
                  {item.tag ? (
                    <View style={st.allProductTagPill}>
                      <Text style={st.allProductTagText}>{item.tag.toUpperCase()}</Text>
                    </View>
                  ) : null}
                </View>
                <Text style={st.allProductName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={st.allProductPrice}>₱{Number(item.price).toLocaleString()}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch();
  const authData = useSelector((state: any) => state.auth?.data ?? null);
  const isLoggedIn = useSelector((state: any) => state.auth?.isLoggedIn ?? false);
  const user = authData?.user ?? authData ?? null;
  const cartCount = useSelector((state: any) => state.cart?.itemCount ?? 0);

  const [notifOpen, setNotifOpen] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const heroRef = useRef<FlatList<any> | null>(null);
  const socketToken = authData?.token ?? authData?.access_token ?? authData?.jwt ?? null;

  const [notifs, setNotifs] = useState<NotificationItem[]>([]);

  const unreadCount = notifs.filter(n => n.unread).length;

  const [activeIndex, setActiveIndex] = useState(() => {
    const rn = navigation.getCurrentRoute?.()?.name;
    const idx = NAV_TABS.findIndex(t => t.route === rn);
    return idx >= 0 ? idx : 0;
  });

  useEffect(() => {
    const unsubscribe = navigation.addListener('state', () => {
      const rn = navigation.getCurrentRoute?.()?.name;
      const idx = NAV_TABS.findIndex(t => t.route === rn);
      setActiveIndex(idx >= 0 ? idx : 0);
    });
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    const unsubNotification = notificationService.onNotification((notification: NotificationItem) => {
      setNotifs(prev => [notification, ...prev].slice(0, 20));
    });

    const unsubWs = wsService.on('message', (message: AnyRecord) => {
      const messageType = String(message?.type || message?.event || message?.kind || '').toLowerCase();
      const looksLikeNotification =
        messageType.includes('notification') ||
        messageType.includes('order') ||
        message?.notification ||
        message?.order ||
        message?.orderId ||
        message?.order_id ||
        message?.status ||
        message?.title ||
        message?.body ||
        message?.text;

      const payload = looksLikeNotification
        ? {
            id: message.id || message.messageId || String(Date.now()),
            emoji: message.emoji || (messageType.includes('order') ? '📦' : '🔔'),
            text:
              message.text ||
              message.body ||
              message.title ||
              message.message ||
              (message.orderId || message.order_id ? `Order ${message.orderId || message.order_id} updated` : 'Notification'),
            time: message.time || 'Just now',
            unread: true,
            title:
              message.title ||
              message.text ||
              (message.orderId || message.order_id ? `Order ${message.orderId || message.order_id}` : 'Notification'),
            body:
              message.body ||
              message.text ||
              message.message ||
              message.status ||
              (message.orderId || message.order_id ? `Status changed to ${message.status || 'updated'}` : ''),
            data: message,
          }
        : null;

      if (payload) {
        notificationService.emitNotification(payload);
      }
    });

    return () => {
      unsubNotification?.();
      unsubWs?.();
    };
  }, []);

  useEffect(() => {
    wsService.connect(socketToken);
    return () => wsService.disconnect();
  }, [socketToken]);

  const go = (route: string, params?: AnyRecord) => {
    if (!route) return;
    try {
      navigation.navigate(route, params);
    } catch (_) {
      try {
        navigation.navigate(route);
      } catch (__) {}
    }
  };

  const openProduct = (product: ProductItem) => {
    const detailRoute = ROUTES.PRODUCT_DETAIL || ROUTES.PRODUCTS;
    go(detailRoute, { productId: product.id, product });
  };

  const handleQuickAdd = (product: ProductItem) => {
    Alert.alert(
      product.name,
      `Add to bag · ₱${Number(product.price).toLocaleString()}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'View product',
          onPress: () => openProduct(product),
        },
        {
          text: 'Add to bag',
          onPress: () => {
            dispatch(addToCart(product, { qty: 1 }));
            Alert.alert('Added', `${product.name} added to your bag.`);
          },
        },
      ],
    );
  };

  const clearNotifs = () => {
    setNotifs([]);
    setNotifOpen(false);
  };

  const onHeroScroll = (e: any) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.round(x / HERO_W);
    if (idx !== heroIndex) setHeroIndex(idx);
  };

  return (
    <SafeAreaView style={st.root}>
      <StatusBar barStyle="dark-content" backgroundColor={C.white} />

      <View style={st.header}>
        <Text style={st.logo}>VERABELLE</Text>
        <View style={st.headerActions}>
          <TouchableOpacity style={st.iconBtn} onPress={() => go(ROUTES.SEARCH)}>
            <Text style={st.iconBtnTxt}>⌕</Text>
          </TouchableOpacity>
          <TouchableOpacity style={st.iconBtn} onPress={() => setNotifOpen(true)}>
            <Text style={st.iconBtnTxt}>🔔</Text>
            {unreadCount > 0 && <View style={st.headerDot} />}
          </TouchableOpacity>
          <TouchableOpacity style={st.bagBtn} onPress={() => go(ROUTES.CART)}>
            <Text style={st.bagBtnTxt}>BAG</Text>
            {cartCount > 0 && (
              <View style={st.bagBadge}>
                <Text style={st.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={st.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={st.scrollContent}
      >
        <FlatList
          ref={heroRef}
          data={HERO_SLIDES}
          keyExtractor={item => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onHeroScroll}
          scrollEventThrottle={16}
          snapToInterval={HERO_W}
          decelerationRate="fast"
          contentContainerStyle={{ paddingRight: 0 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              activeOpacity={0.95}
              style={[st.heroSlide, { width: HERO_W }]}
              onPress={() => go(item.route, item.params)}
            >
              <Image source={getImageSource(item.image)} style={st.heroImage} />
              <View style={st.heroOverlay} />
              <View style={st.heroContent}>
                <Text style={st.heroTag}>{item.tag}</Text>
                <Text style={st.heroTitle}>{item.title}</Text>
                <Text style={st.heroSub}>{item.sub}</Text>
                <View style={st.heroCta}>
                  <Text style={st.heroCtaTxt}>{item.cta}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        />
        <View style={st.dotsRow}>
          {HERO_SLIDES.map((_, i) => (
            <View key={i} style={[st.dot, i === heroIndex && st.dotActive]} />
          ))}
        </View>

        <View style={st.promoStrip}>
          <Text style={st.promoTxt}>FREE SHIPPING ON ORDERS $75+ · EASY RETURNS</Text>
        </View>

        <Text style={st.sectionLabel}>SHOP BY CATEGORY</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={st.catScroll}>
          {CATEGORIES.map(cat => (
            <TouchableOpacity
              key={cat.id}
              style={st.catChip}
              activeOpacity={0.8}
              onPress={() => go(cat.route, cat.params)}
            >
              <Text style={st.catEmoji}>{cat.emoji}</Text>
              <Text style={st.catLabel}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <LiveCatalogSections
          isLoggedIn={isLoggedIn}
          go={go}
          openProduct={openProduct}
          handleQuickAdd={handleQuickAdd}
        />

        {isLoggedIn && user?.email ? (
          <TouchableOpacity style={st.accountTeaser} onPress={() => go(ROUTES.PROFILE)} activeOpacity={0.85}>
            <Text style={st.accountTeaserTxt}>Signed in as {user.email.split('@')[0]} · Orders & profile →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={st.accountTeaser} onPress={() => go(ROUTES.PROFILE)} activeOpacity={0.85}>
            <Text style={st.accountTeaserTxt}>Sign in for faster checkout →</Text>
          </TouchableOpacity>
        )}

        <View style={{ height: 8 }} />
      </ScrollView>

      <View style={st.navBar}>
        {NAV_TABS.map((tab, i) => {
          const active = i === activeIndex;
          const showBagBadge = tab.isBag && cartCount > 0;
          return (
            <TouchableOpacity
              key={tab.label}
              style={st.navTab}
              onPress={() => {
                setActiveIndex(i);
                go(tab.route);
              }}
              activeOpacity={0.7}
            >
              <View style={[st.navIconBox, active && st.navIconBoxActive]}>
                <NavIcon tab={tab} active={active} />
                {showBagBadge && (
                  <View style={st.navBagDot}>
                    <Text style={st.navBagDotTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[st.navLabel, active && st.navLabelActive]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Modal visible={notifOpen} transparent animationType="fade" onRequestClose={() => setNotifOpen(false)}>
        <TouchableWithoutFeedback onPress={() => setNotifOpen(false)}>
          <View style={st.overlay} />
        </TouchableWithoutFeedback>
        <View style={st.notifSheet}>
          <View style={st.notifHead}>
            <Text style={st.notifHeadTitle}>Notifications</Text>
            <TouchableOpacity onPress={clearNotifs}>
              <Text style={st.notifClear}>Clear all</Text>
            </TouchableOpacity>
          </View>
          {notifs.length ? (
            notifs.map((n, i) => (
              <View key={i} style={[st.notifRow, n.unread && st.notifUnread]}>
                <Text style={st.notifEmoji}>{n.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={st.notifText}>{n.text}</Text>
                  <Text style={st.notifTime}>{n.time}</Text>
                </View>
                {n.unread && <View style={st.unreadDot} />}
              </View>
            ))
          ) : (
            <View style={st.notifEmpty}>
              <Text style={st.notifEmptyTitle}>No notifications yet</Text>
              <Text style={st.notifEmptySub}>New alerts will appear here in real time.</Text>
            </View>
          )}
          <TouchableOpacity
            style={st.notifFoot}
            onPress={() => {
              setNotifOpen(false);
              go(ROUTES.PRODUCTS, { filter: 'sale' });
            }}
          >
            <Text style={st.notifFootTxt}>Shop the sale →</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// ─── STYLES ───────────────────────────────────────────────────────────────────
const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.white },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 16 },

  header: {
    paddingTop: TOP_INSET + 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  logo: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 3,
    color: C.black,
  },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  iconBtnTxt: { fontSize: 20, color: C.ink },
  headerDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: C.blush,
  },
  bagBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: C.black,
    borderRadius: 2,
    position: 'relative',
  },
  bagBtnTxt: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: C.white,
  },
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

  heroSlide: {
    height: 220,
    marginHorizontal: 16,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: C.creamWarm,
  },
  heroImage: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  heroContent: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 20,
  },
  heroTag: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 2,
    color: C.white,
    marginBottom: 6,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: C.white,
    lineHeight: 32,
    marginBottom: 4,
  },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginBottom: 12 },
  heroCta: {
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: C.white,
    borderRadius: 2,
  },
  heroCtaTxt: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: C.black },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
    marginBottom: 4,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(0,0,0,0.15)' },
  dotActive: { backgroundColor: C.black, width: 18 },

  promoStrip: {
    marginHorizontal: 16,
    marginTop: 12,
    paddingVertical: 10,
    backgroundColor: C.cream,
    alignItems: 'center',
  },
  promoTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 1, color: C.inkSoft },

  sectionLabel: {
    marginTop: 20,
    marginBottom: 10,
    marginHorizontal: 16,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: C.inkSoft,
  },
  catScroll: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 2,
    backgroundColor: C.white,
    marginRight: 8,
  },
  catEmoji: { fontSize: 14 },
  catLabel: { fontSize: 12, fontWeight: '600', color: C.ink },

  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: C.black },
  sectionLink: { fontSize: 12, fontWeight: '600', color: C.inkSoft },

  railPadding: { paddingHorizontal: 16, gap: 12 },

  productCard: { width: PRODUCT_CARD_W },
  productImageWrap: {
    width: PRODUCT_CARD_W,
    height: 200,
    backgroundColor: C.creamWarm,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  productImage: { width: '100%', height: '100%' },
  productTagPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: C.white,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  productTagText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5, color: C.black },
  quickAddBtn: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  quickAddTxt: { fontSize: 18, fontWeight: '300', color: C.black, marginTop: -2 },
  productName: { fontSize: 12, fontWeight: '600', color: C.ink, marginBottom: 2 },
  productPrice: { fontSize: 12, fontWeight: '700', color: C.black },

  allGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    paddingHorizontal: 16,
  },
  allProductCard: {
    width: (SCREEN_W - 16 * 2 - 12) / 2,
    marginBottom: 12,
  },
  allProductImageWrap: {
    width: '100%',
    aspectRatio: 0.8,
    backgroundColor: C.creamWarm,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 8,
    position: 'relative',
  },
  allProductImage: { width: '100%', height: '100%' },
  allProductTagPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: C.white,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  allProductTagText: { fontSize: 8, fontWeight: '800', letterSpacing: 0.5, color: C.black },
  allProductName: { fontSize: 12, fontWeight: '600', color: C.ink, marginBottom: 2, lineHeight: 16 },
  allProductPrice: { fontSize: 12, fontWeight: '700', color: C.black },

  editorial: {
    marginHorizontal: 16,
    marginTop: 28,
    height: 280,
    borderRadius: 2,
    overflow: 'hidden',
  },
  editorialImage: { width: '100%', height: '100%' },
  editorialOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  editorialContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
  },
  editorialTag: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 2,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 6,
  },
  editorialTitle: { fontSize: 24, fontWeight: '800', color: C.white, marginBottom: 4 },
  editorialSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginBottom: 8 },
  editorialCta: { fontSize: 12, fontWeight: '700', color: C.white },

  accountTeaser: {
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    alignItems: 'center',
  },
  accountTeaserTxt: { fontSize: 12, color: C.inkSoft, fontWeight: '500' },

  emptyCatalog: {
    marginHorizontal: 16,
    marginTop: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.cream,
    alignItems: 'center',
  },
  emptyCatalogTitle: { fontSize: 15, fontWeight: '800', color: C.black, marginBottom: 6 },
  emptyCatalogSub: { fontSize: 12, color: C.inkSoft, textAlign: 'center', lineHeight: 18 },

  navBar: {
    flexDirection: 'row',
    backgroundColor: C.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.border,
    paddingBottom: 10,
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  navTab: { flex: 1, alignItems: 'center', gap: 4, paddingVertical: 6 },
  navIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 0,
    backgroundColor: C.white,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  navIconBoxActive: {
    backgroundColor: C.white,
  },
  navEmoji: { fontSize: 18, color: C.inkSoft },
  navEmojiActive: { color: C.black },
  navBagIconWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  navBagHandle: {
    position: 'absolute',
    top: -3,
    width: 8,
    height: 4,
    borderWidth: 1.2,
    borderColor: C.black,
    borderBottomWidth: 0,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
    backgroundColor: C.white,
  },
  navBagIconBody: {
    width: 12,
    height: 10,
    borderWidth: 1.2,
    borderColor: C.black,
    borderRadius: 2,
    backgroundColor: C.white,
  },
  navBagIconBodyActive: { backgroundColor: C.white },
  navUserIconWrap: {
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navUserHead: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: C.black,
    marginBottom: 1,
  },
  navUserBody: {
    width: 10,
    height: 7,
    borderWidth: 1.2,
    borderColor: C.black,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderBottomWidth: 0,
    backgroundColor: C.white,
  },
  navLabel: { fontSize: 9, color: C.inkSoft, fontWeight: '600' },
  navLabelActive: { color: C.black, fontWeight: '800' },
  navBagDot: {
    position: 'absolute',
    top: -2,
    right: -8,
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: C.blush,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBagDotTxt: { fontSize: 8, fontWeight: '800', color: C.white },

  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  notifSheet: {
    position: 'absolute',
    top: TOP_INSET + 56,
    right: 14,
    left: 14,
    backgroundColor: C.white,
    borderRadius: 4,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  notifHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  notifHeadTitle: { fontSize: 14, fontWeight: '800', color: C.black },
  notifClear: { fontSize: 11, color: C.inkSoft, fontWeight: '600' },
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.border,
  },
  notifUnread: { backgroundColor: 'rgba(196,160,160,0.06)' },
  notifEmoji: { fontSize: 18 },
  notifText: { fontSize: 13, fontWeight: '500', color: C.ink },
  notifTime: { fontSize: 10, color: C.inkSoft, marginTop: 2 },
  unreadDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: C.blush },
  notifFoot: { padding: 14, alignItems: 'center' },
  notifFootTxt: { fontSize: 12, fontWeight: '700', color: C.black },
  notifEmpty: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  notifEmptyTitle: { fontSize: 14, fontWeight: '700', color: C.black, marginBottom: 4 },
  notifEmptySub: { fontSize: 12, color: C.inkSoft, textAlign: 'center' },
});
