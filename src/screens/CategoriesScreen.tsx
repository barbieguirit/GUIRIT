// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import React from 'react';
import {
  Dimensions,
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
import { useSelector } from 'react-redux';
import { ROUTES } from '../utils';

const { width: SCREEN_W } = Dimensions.get('window');
const CARD_GAP = 12;
const CARD_W = (SCREEN_W - 16 * 2 - CARD_GAP) / 2;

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

const COLLECTIONS = [
  {
    id: 'spring',
    title: 'Spring Collection',
    subtitle: 'Light layers',
    image: 'hero2.jpg',
    params: { collection: 'spring' },
  },
  {
    id: 'editorial',
    title: 'Editorial Essentials',
    subtitle: 'Clean and minimal',
    image: 'hero1.jpg',
    params: { collection: 'editorial' },
  },
];

const CATEGORIES = [
  {
    id: 'dress',
    title: 'Dresses',
    subtitle: 'Occasion and casual',
    image: 'Dress1.jpg',
  },
  {
    id: 'top',
    title: 'Tops',
    subtitle: 'Soft textures',
    image: 'Top1.jpg',
  },
  {
    id: 'bottom',
    title: 'Bottoms',
    subtitle: 'Skirts and trousers',
    image: 'Bottom1.jpg',
  },
  {
    id: 'set',
    title: 'Outerwear',
    subtitle: 'Matching pieces',
    image: 'Outerwear1.jpg',
  },

];

export default function CategoriesScreen() {
  const navigation = useNavigation();
  const cartCount = useSelector(state => state.cart?.itemCount ?? 0);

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
        <Text style={s.headerTitle}>Categories</Text>
        <TouchableOpacity style={s.bagBtn} onPress={() => go(ROUTES.CART)}>
          <Text style={s.bagBtnTxt}>BAG</Text>
          {cartCount > 0 && (
            <View style={s.bagBadge}>
              <Text style={s.bagBadgeTxt}>{cartCount > 9 ? '9+' : cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={CATEGORIES}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={s.row}
        contentContainerStyle={s.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={s.sectionTitle}>Featured collections</Text>
            <FlatList
              horizontal
              data={COLLECTIONS}
              keyExtractor={item => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={s.collectionList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={s.collectionCard}
                  activeOpacity={0.9}
                  onPress={() => go(ROUTES.PRODUCTS, item.params)}
                >
                  <Image source={getImageSource(item.image)} style={s.collectionImage} />
                  <View style={s.collectionOverlay} />
                  <View style={s.collectionText}>
                    <Text style={s.collectionTitle}>{item.title}</Text>
                    <Text style={s.collectionSub}>{item.subtitle}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
            <Text style={[s.sectionTitle, { marginTop: 12 }]}>Browse categories</Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[s.card, { width: CARD_W }]}
            activeOpacity={0.9}
            onPress={() => go(ROUTES.PRODUCTS, { category: item.id })}
          >
            <Image source={getImageSource(item.image)} style={s.cardImage} />
            <View style={s.cardOverlay} />
            <View style={s.cardText}>
              <Text style={s.cardTitle}>{item.title}</Text>
              <Text style={s.cardSub}>{item.subtitle}</Text>
            </View>
          </TouchableOpacity>
        )}
      />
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
  sectionTitle: { fontSize: 14, fontWeight: '700', color: C.ink, marginBottom: 10 },
  collectionList: { paddingBottom: 6 },
  collectionCard: {
    width: 220,
    height: 130,
    borderRadius: 14,
    marginRight: 12,
    overflow: 'hidden',
  },
  collectionImage: { width: '100%', height: '100%' },
  collectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  collectionText: { position: 'absolute', left: 12, bottom: 12 },
  collectionTitle: { color: C.white, fontSize: 14, fontWeight: '700' },
  collectionSub: { color: C.white, fontSize: 12, opacity: 0.9 },
  row: { justifyContent: 'space-between', marginBottom: 12 },
  card: {
    height: 160,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: C.creamWarm,
  },
  cardImage: { width: '100%', height: '100%' },
  cardOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.18)',
  },
  cardText: { position: 'absolute', left: 12, bottom: 12 },
  cardTitle: { color: C.white, fontSize: 14, fontWeight: '700' },
  cardSub: { color: C.white, fontSize: 12, opacity: 0.9 },
});

