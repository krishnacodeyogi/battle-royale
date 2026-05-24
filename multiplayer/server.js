/**
 * 1v1 Battle Royale Shooter — Server
 * Serves the static client from /public and runs the Socket.io matchmaking.
 * Run: node server.js
 */

const path = require('path');
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');

const app = express();
app.use(cors());
app.use(express.static(path.join(__dirname, 'public')));

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_HEALTH = 100;

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

const waitingQueue = [];
const rooms = new Map();          // roomName -> { players: { [socketId]: { health } }, active }
const socketRoomMap = new Map();  // socketId -> roomName

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function removeFromQueue(socketId) {
  const idx = waitingQueue.indexOf(socketId);
  if (idx !== -1) waitingQueue.splice(idx, 1);
}

function createRoom(socketA, socketB) {
  const roomName = `room-${socketA.id}-${socketB.id}`;

  socketA.join(roomName);
  socketB.join(roomName);

  socketRoomMap.set(socketA.id, roomName);
  socketRoomMap.set(socketB.id, roomName);

  rooms.set(roomName, {
    active: true,
    players: {
      [socketA.id]: { health: MAX_HEALTH },
      [socketB.id]: { health: MAX_HEALTH },
    },
  });

  socketA.emit('matchFound', {
    roomName, playerId: socketA.id, opponentId: socketB.id, maxHealth: MAX_HEALTH,
  });
  socketB.emit('matchFound', {
    roomName, playerId: socketB.id, opponentId: socketA.id, maxHealth: MAX_HEALTH,
  });

  console.log(`[MATCH] ${socketA.id} <-> ${socketB.id} in ${roomName}`);
}

function destroyRoom(roomName) {
  const room = rooms.get(roomName);
  if (!room) return;
  for (const socketId of Object.keys(room.players)) {
    socketRoomMap.delete(socketId);
    const s = io.sockets.sockets.get(socketId);
    if (s) s.leave(roomName);
  }
  rooms.delete(roomName);
  console.log(`[CLEANUP] room ${roomName} destroyed`);
}

function endMatch(roomName, winnerId, loserId) {
  const room = rooms.get(roomName);
  if (!room || !room.active) return;
  room.active = false;
  io.to(roomName).emit('gameOver', { winnerId, loserId });
  console.log(`[GAMEOVER] ${roomName} winner=${winnerId} loser=${loserId}`);
  setTimeout(() => destroyRoom(roomName), 100);
}

// ---------------------------------------------------------------------------
// Socket handlers
// ---------------------------------------------------------------------------

io.on('connection', (socket) => {
  console.log(`[CONN] ${socket.id} connected`);

  socket.on('findMatch', () => {
    if (waitingQueue.includes(socket.id) || socketRoomMap.has(socket.id)) return;

    if (waitingQueue.length === 0) {
      waitingQueue.push(socket.id);
      socket.emit('waitingForOpponent');
      console.log(`[QUEUE] ${socket.id} waiting`);
    } else {
      const opponentId = waitingQueue.shift();
      const opponentSocket = io.sockets.sockets.get(opponentId);
      if (!opponentSocket) {
        waitingQueue.push(socket.id);
        socket.emit('waitingForOpponent');
        return;
      }
      createRoom(socket, opponentSocket);
    }
  });

  socket.on('playerUpdate', (data) => {
    const roomName = socketRoomMap.get(socket.id);
    if (!roomName) return;
    socket.to(roomName).emit('opponentUpdate', data);
  });

  socket.on('playerShoot', (data) => {
    const roomName = socketRoomMap.get(socket.id);
    const room = rooms.get(roomName);
    if (!room || !room.active) return;
    socket.to(roomName).emit('opponentShoot', { ...data, shooterId: socket.id });
  });

  socket.on('registerHit', ({ targetId, damage }) => {
    const roomName = socketRoomMap.get(socket.id);
    const room = rooms.get(roomName);
    if (!room || !room.active) return;

    const target = room.players[targetId];
    if (!target) return;

    const dmg = Math.max(0, Math.min(100, Number(damage) || 0));
    target.health = Math.max(0, target.health - dmg);

    io.to(roomName).emit('healthUpdate', { socketId: targetId, newHealth: target.health });

    if (target.health <= 0) endMatch(roomName, socket.id, targetId);
  });

  socket.on('leaveMatch', () => handleLeave(socket));

  socket.on('disconnect', () => {
    console.log(`[DISC] ${socket.id} disconnected`);
    handleLeave(socket);
  });
});

function handleLeave(socket) {
  removeFromQueue(socket.id);

  const roomName = socketRoomMap.get(socket.id);
  if (!roomName) return;

  const room = rooms.get(roomName);
  if (room && room.active) {
    const survivorId = Object.keys(room.players).find((id) => id !== socket.id);
    if (survivorId) {
      io.to(roomName).emit('opponentDisconnected', { socketId: socket.id });
      endMatch(roomName, survivorId, socket.id);
    } else {
      destroyRoom(roomName);
    }
  } else {
    socketRoomMap.delete(socket.id);
  }
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
