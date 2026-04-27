const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

app.use(express.static(path.join(__dirname, 'public')));

// rooms[roomId] = { p1: ws, p2: ws, state: {...} }
const rooms = {};

function genRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = '';
  for (let i = 0; i < 5; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

function calcHints(secret, guess) {
  const sArr = secret.split(''), gArr = guess.split('');
  const result = ['miss','miss','miss','miss'];
  const sUsed = [false,false,false,false], gUsed = [false,false,false,false];
  // Primero exactos
  for (let i = 0; i < 4; i++) {
    if (sArr[i] === gArr[i]) { result[i] = 'exact'; sUsed[i] = gUsed[i] = true; }
  }
  // Luego cercanos
  for (let i = 0; i < 4; i++) {
    if (!gUsed[i]) for (let j = 0; j < 4; j++) {
      if (!sUsed[j] && gArr[i] === sArr[j]) { result[i] = 'close'; sUsed[j] = gUsed[i] = true; break; }
    }
  }
  const exact = result.filter(r=>r==='exact').length;
  const close = result.filter(r=>r==='close').length;
  return { exact, close, miss: 4 - exact - close, digits: result };
}

function send(ws, data) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));
}

function broadcastState(room) {
  const { state, p1, p2 } = room;
  // Cada jugador ve su propio secreto y los intentos de ambos
  if (p1) send(p1, { type: 'state', role: 'p1', state: sanitizeState(state, 'p1') });
  if (p2) send(p2, { type: 'state', role: 'p2', state: sanitizeState(state, 'p2') });
}

function sanitizeState(state, role) {
  // No revelar el secreto del rival hasta que gane alguien
  return {
    ...state,
    p1Secret: role === 'p1' || state.winner ? state.p1Secret : '????',
    p2Secret: role === 'p2' || state.winner ? state.p2Secret : '????',
  };
}

wss.on('connection', (ws) => {
  ws.roomId = null;
  ws.role = null;

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'create') {
      let roomId = genRoomId();
      while (rooms[roomId]) roomId = genRoomId();

      const state = {
        roomId,
        p1Secret: msg.secret,
        p2Secret: null,
        p1Guesses: [],
        p2Guesses: [],
        currentTurn: 'p1',
        winner: null,
        phase: 'waiting' // waiting | playing | done
      };

      rooms[roomId] = { p1: ws, p2: null, state };
      ws.roomId = roomId;
      ws.role = 'p1';

      send(ws, { type: 'created', roomId, role: 'p1' });
    }

    else if (msg.type === 'join') {
      const roomId = (msg.roomId || '').toUpperCase().trim();
      const room = rooms[roomId];

      if (!room) return send(ws, { type: 'error', message: 'Sala no encontrada. Verifica el código.' });
      if (room.p2) return send(ws, { type: 'error', message: 'Esta sala ya está llena.' });
      if (!room.state.p1Secret) return send(ws, { type: 'error', message: 'Sala inválida.' });

      room.p2 = ws;
      room.state.p2Secret = msg.secret;
      room.state.phase = 'playing';
      ws.roomId = roomId;
      ws.role = 'p2';

      send(ws, { type: 'joined', roomId, role: 'p2' });
      broadcastState(room);
    }

    else if (msg.type === 'guess') {
      const room = rooms[ws.roomId];
      if (!room) return;
      const { state } = room;
      if (state.winner) return;
      if (state.currentTurn !== ws.role) return send(ws, { type: 'error', message: 'No es tu turno.' });

      const guess = (msg.guess || '').trim();
      if (!/^\d{4}$/.test(guess)) return send(ws, { type: 'error', message: 'Ingresa exactamente 4 dígitos.' });

      const theirSecret = ws.role === 'p1' ? state.p2Secret : state.p1Secret;
      const hints = calcHints(theirSecret, guess);

      if (ws.role === 'p1') state.p1Guesses.push({ guess, hints });
      else state.p2Guesses.push({ guess, hints });

      if (hints.exact === 4) {
        state.winner = ws.role;
        state.phase = 'done';
      } else {
        state.currentTurn = ws.role === 'p1' ? 'p2' : 'p1';
      }

      broadcastState(room);
    }
  });

  ws.on('close', () => {
    const room = rooms[ws.roomId];
    if (!room) return;
    const other = ws.role === 'p1' ? room.p2 : room.p1;
    if (other) send(other, { type: 'opponent_left' });
    // Limpiar sala después de 1 hora
    setTimeout(() => { delete rooms[ws.roomId]; }, 3600000);
  });
});

// Limpiar salas viejas cada hora
setInterval(() => {
  const now = Date.now();
  for (const [id, room] of Object.entries(rooms)) {
    if (now - (room.state.createdAt || now) > 3600000) delete rooms[id];
  }
}, 3600000);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Numble corriendo en puerto ${PORT}`));
