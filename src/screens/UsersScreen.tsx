// @ts-nocheck

import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { SafeAreaView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ROUTES } from '../utils';

export default function UsersScreen() {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={s.container}>
        <Text style={s.title}>Users</Text>
        <Text style={s.sub}>Manage users, roles, and profile shortcuts here.</Text>

        <TouchableOpacity style={s.card} onPress={() => navigation.navigate(ROUTES.PROFILE)} activeOpacity={0.8}>
          <Text style={s.cardEmoji}>👤</Text>
          <View style={{ flex: 1 }}>
            <Text style={s.cardTitle}>Profile</Text>
            <Text style={s.cardSub}>Open the profile screen</Text>
          </View>
          <Text style={s.cardArrow}>➡️</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  sub: { fontSize: 14, color: '#666' },
  card: {
    marginTop: 20,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(58,50,50,0.08)',
    backgroundColor: '#f9f4ee',
  },
  cardEmoji: { fontSize: 20 },
  cardTitle: { fontSize: 14, fontWeight: '700', color: '#3A3232' },
  cardSub: { fontSize: 11, color: '#7A6F6F', marginTop: 2 },
  cardArrow: { fontSize: 16 },
});

