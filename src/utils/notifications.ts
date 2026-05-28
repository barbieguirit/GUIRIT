// @ts-nocheck

/**
 * Notification service — handles FCM push + local notifications.
 * Call notificationService.init() once on app start.
 */

import { Alert } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requestJsonWithFallback } from '../app/api/auth';

const ORDER_STATUS_SNAPSHOT_KEY = 'order_status_snapshot';
const ORDER_STATUS_POLL_MS = 30000;

class NotificationService {
  constructor() {
    this.listeners = new Set();
    this.initialized = false;
    this.unsubscribers = [];
    this.orderWatcherTimer = null;
  }

  async init() {
    if (this.initialized) return;
    this.initialized = true;

    await this._requestPermission();
    await this._saveFCMToken();
    this._onForegroundMessage();
    this._onBackgroundMessage();
    this._onNotificationOpenedApp();
    await this._handleInitialNotification();
    this._startOrderStatusWatcher();
  }

  async _requestPermission() {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;

    if (enabled) {
      console.log('[Notifications] Permission granted:', authStatus);
    } else {
      console.warn('[Notifications] Permission denied');
    }

    // Also request notifee permission (required for iOS local notifications)
    await notifee.requestPermission();
  }

  async _saveFCMToken() {
    try {
      const token = await messaging().getToken();
      if (token) {
        await AsyncStorage.setItem('fcmToken', token);
        console.log('[Notifications] FCM Token:', token);
      }
    } catch (e) {
      console.warn('[Notifications] Failed to get FCM token:', e.message);
    }

    messaging().onTokenRefresh(async token => {
      await AsyncStorage.setItem('fcmToken', token);
      console.log('[Notifications] FCM Token refreshed:', token);
    });
  }

  // ─── Local Notification Helpers ───────────────────────────────────────────

  async _createChannel() {
    return await notifee.createChannel({
      id: 'default',
      name: 'Default Channel',
      importance: AndroidImportance.HIGH,
    });
  }

  async showLocalNotification(title, body, data = {}) {
    try {
      const channelId = await this._createChannel();
      await notifee.displayNotification({
        title,
        body,
        android: { channelId },
        data,
      });
    } catch (e) {
      console.warn('[Notifications] Local notification failed:', e.message);
    }
  }

  // ─── FCM Handlers ─────────────────────────────────────────────────────────

  _onForegroundMessage() {
    const unsubscribe = messaging().onMessage(async remoteMessage => {
      console.log('[Notifications] Foreground message:', remoteMessage);
      const payload = this._normalizeRemoteMessage(remoteMessage);
      const { title, body } = remoteMessage.notification || {};

      // Show as a real local notification instead of Alert
      if (title || body) {
        await this.showLocalNotification(
          title || 'Notification',
          body || '',
          payload.data,
        );
      }

      this._emit(payload);
    });

    this.unsubscribers.push(unsubscribe);
  }

  _onBackgroundMessage() {
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('[Notifications] Background message:', remoteMessage);
    });
  }

  _onNotificationOpenedApp() {
    const unsubscribe = messaging().onNotificationOpenedApp(remoteMessage => {
      if (!remoteMessage) return;
      console.log('[Notifications] Opened from notification:', remoteMessage);
      this._emit(this._normalizeRemoteMessage(remoteMessage));
    });

    this.unsubscribers.push(unsubscribe);
  }

  async _handleInitialNotification() {
    try {
      const remoteMessage = await messaging().getInitialNotification();
      if (remoteMessage) {
        console.log('[Notifications] Initial notification:', remoteMessage);
        this._emit(this._normalizeRemoteMessage(remoteMessage));
      }
    } catch (error) {
      console.warn('[Notifications] Failed to read initial notification:', error.message);
    }
  }

  async getFCMToken() {
    return AsyncStorage.getItem('fcmToken');
  }

  // ─── Order Status Watcher ─────────────────────────────────────────────────

  _startOrderStatusWatcher() {
    if (this.orderWatcherTimer) {
      return;
    }

    const tick = async () => {
      try {
        await this._syncOrderStatusNotifications();
      } catch (error) {
        console.warn('[Notifications] Order watcher failed:', error.message);
      }
    };

    tick();
    this.orderWatcherTimer = setInterval(tick, ORDER_STATUS_POLL_MS);
  }

  _formatOrderStatus(status) {
    return String(status || 'updated').trim().toLowerCase();
  }

  async _syncOrderStatusNotifications() {
    const token = await AsyncStorage.getItem('token');
    if (!token) {
      return;
    }

    let response;
    let data;

    try {
      ({ response, data } = await requestJsonWithFallback('/api/mobile/orders', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }));
    } catch (error) {
      if (/Cannot reach API server/i.test(error?.message || '')) {
        return;
      }

      throw error;
    }

    if (!response?.ok) {
      return;
    }

    const rawOrders = Array.isArray(data)
      ? data
      : Array.isArray(data?.orders)
        ? data.orders
        : Array.isArray(data?.items)
          ? data.items
          : data?.order
            ? [data.order]
            : [];

    const nextSnapshot = {};
    const previousSnapshotRaw = await AsyncStorage.getItem(ORDER_STATUS_SNAPSHOT_KEY);
    const previousSnapshot = previousSnapshotRaw ? JSON.parse(previousSnapshotRaw) : {};

    rawOrders.forEach(order => {
      const orderId = String(order?.id || order?.orderId || order?._id || '').trim();
      if (!orderId) {
        return;
      }

      const status = String(order?.status || order?.orderStatus || order?.order_status || 'Preparing').trim();
      nextSnapshot[orderId] = status;

      const previousStatus = previousSnapshot[orderId];
      if (previousStatus && previousStatus !== status) {
        const formattedStatus = this._formatOrderStatus(status);

        // Show a local notification for order status changes
        this.showLocalNotification(
          `Order ${orderId}`,
          `Order ${orderId} is now ${formattedStatus}`,
          { orderId, previousStatus, status, formattedStatus },
        );

        this._emit({
          id: `${orderId}-${Date.now()}`,
          emoji: '📦',
          title: `Order ${orderId}`,
          body: `Order ${orderId} is now ${formattedStatus}`,
          text: `Order ${orderId} is now ${formattedStatus}`,
          time: 'Just now',
          unread: true,
          data: {
            orderId,
            previousStatus,
            status,
            formattedStatus,
          },
        });
      }
    });

    await AsyncStorage.setItem(ORDER_STATUS_SNAPSHOT_KEY, JSON.stringify(nextSnapshot));
  }

  // ─── Listener Management ──────────────────────────────────────────────────

  onNotification(handler) {
    if (typeof handler !== 'function') return () => {};
    this.listeners.add(handler);
    return () => this.listeners.delete(handler);
  }

  emitNotification(notification) {
    this._emit(notification);
  }

  _emit(notification) {
    this.listeners.forEach(handler => {
      try {
        handler(notification);
      } catch (error) {
        console.warn('[Notifications] Listener failed:', error.message);
      }
    });
  }

  _normalizeRemoteMessage(remoteMessage = {}) {
    const orderId = remoteMessage?.data?.orderId || remoteMessage?.data?.order_id || remoteMessage?.data?.id;
    const status = remoteMessage?.data?.status || remoteMessage?.data?.orderStatus || remoteMessage?.data?.order_status;
    const title =
      remoteMessage?.notification?.title ||
      remoteMessage?.data?.title ||
      remoteMessage?.data?.heading ||
      remoteMessage?.title ||
      (orderId ? `Order ${orderId}` : null) ||
      'Notification';
    const body =
      remoteMessage?.notification?.body ||
      remoteMessage?.data?.body ||
      remoteMessage?.data?.message ||
      remoteMessage?.body ||
      (orderId && status ? `Status changed to ${status}` : '') ||
      '';
    const emoji = remoteMessage?.data?.emoji || remoteMessage?.emoji || (orderId ? '📦' : '🔔');
    return {
      id: remoteMessage?.messageId || String(Date.now()),
      emoji,
      text: body || title,
      time: 'Just now',
      unread: true,
      title,
      body,
      data: {
        ...(remoteMessage?.data || {}),
        orderId,
        status,
      },
    };
  }

  destroy() {
    this.unsubscribers.forEach(unsubscribe => {
      try {
        unsubscribe?.();
      } catch (_) {}
    });
    clearInterval(this.orderWatcherTimer);
    this.orderWatcherTimer = null;
    this.unsubscribers = [];
    this.initialized = false;
  }
}

export const notificationService = new NotificationService();