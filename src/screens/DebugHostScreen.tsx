// @ts-nocheck

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { setRuntimeApiHost, clearRuntimeApiHost } from '../app/api/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DebugHostScreen = () => {
  const [value, setValue] = useState('');
  const [current, setCurrent] = useState(null);
  const navigation = useNavigation();

  useEffect(() => {
    AsyncStorage.getItem('MANUAL_API_HOST_RUNTIME').then(v => {
      setCurrent(v || null);
      if (v) setValue(v);
    });
  }, []);

  const save = async () => {
    try {
      await setRuntimeApiHost(value || null);
      setCurrent(value || null);
      Alert.alert('Saved', `Runtime host set to ${value || 'cleared'}`);
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to save');
    }
  };

  const clearAll = async () => {
    await clearRuntimeApiHost();
    setCurrent(null);
    setValue('');
    Alert.alert('Cleared', 'Runtime host cleared');
    navigation.goBack();
  };

  return (
    <View style={st.root}>
      <Text style={st.heading}>Debug: Runtime API Host</Text>
      <Text style={st.note}>Current: {current || '— (none) —'}</Text>
      <TextInput
        value={value}
        onChangeText={setValue}
        placeholder="https://your-tunnel.ngrok.io or http://10.0.2.2:8000"
        style={st.input}
        autoCapitalize="none"
        keyboardType={Platform.OS === 'ios' ? 'url' : 'default'}
      />

      <View style={st.row}>
        <TouchableOpacity style={st.btn} onPress={save}>
          <Text style={st.btnText}>Save</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[st.btn, st.clearBtn]} onPress={clearAll}>
          <Text style={[st.btnText, st.clearText]}>Clear</Text>
        </TouchableOpacity>
      </View>

      <Text style={st.hint}>
        This override is stored locally and lets this app instance contact a
        different API host without rebuilding the binary.
      </Text>
    </View>
  );
};

const st = StyleSheet.create({
  root: { flex: 1, padding: 20, backgroundColor: '#fff' },
  heading: { fontSize: 18, fontWeight: '800', marginBottom: 8 },
  note: { fontSize: 13, color: '#666', marginBottom: 12 },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', gap: 12 },
  btn: {
    flex: 1,
    backgroundColor: '#000',
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
  },
  btnText: { color: '#fff', fontWeight: '700' },
  clearBtn: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd' },
  clearText: { color: '#333' },
  hint: { marginTop: 16, color: '#666', fontSize: 12 },
});

export default DebugHostScreen;
