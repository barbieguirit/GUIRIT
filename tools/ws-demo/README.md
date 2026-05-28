# WebSocket demo server

This small Node.js server lets you test realtime behavior with the app's `wsService`.

Prerequisites
- Node.js (14+)

Install and run

```bash
cd tools/ws-demo
npm install
npm start
```

By default the server listens on `ws://localhost:8080`.

Client usage
- Point your `WS_URL` env var to the demo server, e.g. `ws://10.0.2.2:8080` for Android emulator, or `ws://<your-host-ip>:8080` for a device on same network.
- The demo echos messages and broadcasts any message with `type: 'order.created'` to all connected clients.

Example (send via browser console):

```js
const ws = new WebSocket('ws://localhost:8080');
ws.onmessage = e => console.log('msg', e.data);
ws.onopen = () => ws.send(JSON.stringify({ type: 'order.created', order: { id: 123, total: 200 } }));
```
