// @ts-nocheck

import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';

function formatError(err) {
  if (!err) return { code: 'unknown', message: 'An unknown error occurred.' };
  const code = err.code || err.message || 'unknown';
  if (String(code).toLowerCase().includes('permission')) {
    return { code: 'permission-denied', message: 'You do not have permission to perform this action.' };
  }
  if (String(code).toLowerCase().includes('network')) {
    return { code: 'network-error', message: 'Network error. Check your connection and try again.' };
  }
  return { code, message: err.message || String(err) };
}

async function currentUid() {
  const user = auth().currentUser;
  return user ? user.uid : null;
}

function withTimeout(promise, ms = 15000) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ __timedOut: true }), ms);
  });
  return Promise.race([promise, timeout]).then(res => {
    clearTimeout(timer);
    return res;
  });
}

async function safeWriteWishlistItem(item) {
  try {
    const uid = await currentUid();
    if (!uid) return { ok: false, code: 'auth-required', message: 'Please sign in to save items to your wishlist.' };
    const id = item.id || item.slug || Date.now().toString();
    const ref = firestore().collection('users').doc(uid).collection('wishlist').doc(id);
    const write = ref.set({ ...item, updatedAt: firestore.FieldValue.serverTimestamp() });
    const result = await withTimeout(write, 15000);
    if (result && result.__timedOut) {
      return { ok: false, code: 'timeout', message: 'Save timed out. Check your network and try again.' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, ...formatError(err), raw: err };
  }
}

async function safeDeleteWishlistItem(docId) {
  try {
    const uid = await currentUid();
    if (!uid) return { ok: false, code: 'auth-required', message: 'Please sign in to modify your wishlist.' };
    const ref = firestore().collection('users').doc(uid).collection('wishlist').doc(String(docId));
    const del = ref.delete();
    const result = await withTimeout(del, 15000);
    if (result && result.__timedOut) {
      return { ok: false, code: 'timeout', message: 'Delete timed out. Check your network and try again.' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, ...formatError(err), raw: err };
  }
}

async function safeCreateOrder(order) {
  try {
    const uid = await currentUid();
    console.log('[safeCreateOrder] Creating order for uid:', uid);
    const payload = { ...order, uid: uid || null, createdAt: firestore.FieldValue.serverTimestamp() };
    console.log('[safeCreateOrder] Payload:', JSON.stringify(payload, null, 2));
    const addPromise = firestore().collection('orders').add(payload);
    console.log('[safeCreateOrder] Add promise created, waiting for result...');
    const res = await withTimeout(addPromise, 15000);
    console.log('[safeCreateOrder] Got result:', res);
    if (res && res.__timedOut) {
      console.log('[safeCreateOrder] TIMEOUT after 15s');
      return { ok: false, code: 'timeout', message: 'Order timed out. Check your network and try again.' };
    }
    console.log('[safeCreateOrder] Success with id:', res.id);
    return { ok: true, id: res.id };
  } catch (err) {
    console.log('[safeCreateOrder] Error caught:', err);
    const formatted = formatError(err);
    console.log('[safeCreateOrder] Formatted error:', formatted);
    return { ok: false, ...formatted, raw: err };
  }
}

export { formatError, safeWriteWishlistItem, safeDeleteWishlistItem, safeCreateOrder };