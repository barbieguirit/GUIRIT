// Simple WebSocket demo server
const WebSocket = require('ws');

const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });

console.log(`WS demo server listening on ws://localhost:${port}`);

function broadcast(data) {
  const json = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(json);
    }
  });
}

wss.on('connection', (ws, req) => {
  console.log('Client connected', req.socket.remoteAddress);

  ws.on('message', message => {
    try {
      const data = JSON.parse(message);
      console.log('Received:', data);
      // Echo back
      ws.send(JSON.stringify({ type: 'echo', payload: data }));

      // If client announces an order, broadcast to all clients
      if (data && data.type === 'order.created') {
        broadcast({ type: 'order.created', order: data.order, time: Date.now() });
      }
    } catch (e) {
      console.log('Raw message:', message.toString());
      ws.send(JSON.stringify({ type: 'raw', payload: message.toString() }));
    }
  });

  ws.on('close', () => console.log('Client disconnected'));
});

// Simple heartbeat
setInterval(() => {
  broadcast({ type: 'ping', time: Date.now() });
}, 30000);
