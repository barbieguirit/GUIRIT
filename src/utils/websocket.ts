// @ts-nocheck

/**
 * WebSocket service — singleton connection manager.
 * Usage:
 *   wsService.connect(token)
 *   wsService.send({ type: 'ping' })
 *   wsService.on('message', handler)
 *   wsService.disconnect()
 */

import { WS_URL } from '@env';

const WS_BASE = WS_URL?.trim() || null;

class WebSocketService {
  constructor() {
    this.ws = null;
    this.listeners = {};
    this.reconnectTimer = null;
    this.shouldReconnect = false;
    this.token = null;
  }

  connect(token) {
    this.token = token;
    this.shouldReconnect = true;
    this._open();
  }

  _open() {
    if (!WS_BASE) {
      console.log('[WS] Disabled: no WS_URL configured');
      return;
    }

    if (this.ws) {
      this.ws.close();
    }

    const url = this.token ? `${WS_BASE}?token=${this.token}` : WS_BASE;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log('[WS] Connected');
      this._emit('open');
    };

    this.ws.onmessage = event => {
      try {
        const data = JSON.parse(event.data);
        console.log('[WS] Message:', data);
        this._emit('message', data);
      } catch {
        this._emit('message', event.data);
      }
    };

    this.ws.onerror = error => {
      console.warn('[WS] Error:', error?.message || error);
      this._emit('error', error);
    };

    this.ws.onclose = event => {
      console.log('[WS] Closed:', event.code, event.reason);
      this._emit('close', event);
      if (this.shouldReconnect && this._shouldReconnect(event)) {
        this.reconnectTimer = setTimeout(() => this._open(), 5000);
      }
    };
  }

  _shouldReconnect(event) {
    if (!event) return true;

    const reason = String(event.reason || '').toLowerCase();
    if (event.code === 1006) return false;
    if (reason.includes('too many follow-up requests')) return false;
    if (reason.includes('too many requests')) return false;

    return true;
  }

  send(data) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('[WS] Cannot send — not connected');
    }
  }

  disconnect() {
    this.shouldReconnect = false;
    clearTimeout(this.reconnectTimer);
    this.ws?.close();
    this.ws = null;
  }

  on(event, handler) {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(handler);
    // Return unsubscribe fn
    return () => {
      this.listeners[event] = this.listeners[event].filter(h => h !== handler);
    };
  }

  _emit(event, data) {
    (this.listeners[event] || []).forEach(h => h(data));
  }
}

export const wsService = new WebSocketService();