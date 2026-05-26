// @ts-nocheck

/**
 * CrashTestScreen — for QA/testing only.
 * Demonstrates Crashlytics logging and a forced JS crash.
 * Remove or gate behind __DEV__ before production.
 */

import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import crashlytics from '@react-native-firebase/crashlytics';

export default function CrashTestScreen() {
  const logError = async () => {
    await crashlytics().log('User tapped log error button');
    await crashlytics().setAttributes({ role: 'tester', screen: 'CrashTest' });
    crashlytics().recordError(new Error('Test non-fatal error from CrashTestScreen'));
    Alert.alert('Logged', 'Non-fatal error sent to Crashlytics.');
  };

  const forceCrash = () => {
    Alert.alert(
      'Force Crash',
      'This will crash the app to test Crashlytics. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Crash',
          style: 'destructive',
          onPress: () => crashlytics().crash(),
        },
      ],
    );
  };

  return (
    <View style={s.root}>
      <Text style={s.title}>Crash Testing</Text>
      <Text style={s.sub}>Use these buttons to verify Crashlytics is working.</Text>

      <TouchableOpacity style={s.btnWarn} onPress={logError}>
        <Text style={s.btnTxt}>Log Non-Fatal Error</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.btnDanger} onPress={forceCrash}>
        <Text style={s.btnTxt}>Force Crash</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  root:     { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: '#FAFAFA' },
  title:    { fontSize: 22, fontWeight: '800', color: '#2D2D2D', marginBottom: 8 },
  sub:      { fontSize: 13, color: '#9AA0A6', textAlign: 'center', marginBottom: 40 },
  btnWarn:  { backgroundColor: '#E8A838', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32, marginBottom: 16, width: '100%', alignItems: 'center' },
  btnDanger:{ backgroundColor: '#E86B54', borderRadius: 12, paddingVertical: 14, paddingHorizontal: 32, width: '100%', alignItems: 'center' },
  btnTxt:   { color: '#fff', fontWeight: '700', fontSize: 15 },
});

