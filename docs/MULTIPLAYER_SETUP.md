# Multiplayer Setup Guide

This Battle Royale game includes a multiplayer foundation using WebSockets. Here's how to set it up:

## Architecture

- **Client**: React/Next.js with Three.js for 3D rendering
- **Network**: WebSocket-based real-time communication
- **Fallback**: Offline mode with AI bots if server unavailable

## Running in Offline Mode (Default)

The game automatically runs in offline mode with AI bots if no multiplayer server is available. No setup required!

## Setting Up Multiplayer Server (Optional)

To enable real multiplayer, you'll need to create a WebSocket server:

### Option 1: Node.js WebSocket Server

1. Create a new directory: `multiplayer-server`
2. Install dependencies:
   ```bash
   npm init -y
   npm install ws
   ```

3. Create `server.js`:
   ```javascript
   const WebSocket = require('ws');
   const wss = new WebSocket.Server({ port: 3001 });

   const players = new Map();

   wss.on('connection', (ws) => {
     console.log('New player connected');

     ws.on('message', (data) => {
       const message = JSON.parse(data);
       
       switch(message.type) {
         case 'join':
           players.set(message.playerId, {
             id: message.playerId,
             name: message.playerName,
             ws: ws
           });
           // Broadcast player list
           broadcast({ type: 'player_list', players: Array.from(players.values()) });
           break;
           
         case 'move':
         case 'shoot':
         case 'hit':
           // Broadcast to all other players
           broadcast(message, message.playerId);
           break;
       }
     });

     ws.on('close', () => {
       // Remove player and notify others
       players.forEach((player, id) => {
         if (player.ws === ws) {
           players.delete(id);
         }
       });
     });
   });

   function broadcast(message, excludeId) {
     players.forEach((player) => {
       if (player.id !== excludeId && player.ws.readyState === WebSocket.OPEN) {
         player.ws.send(JSON.stringify(message));
       }
     });
   }

   console.log('Multiplayer server running on ws://localhost:3001');
   ```

4. Run the server:
   ```bash
   node server.js
   ```

### Option 2: Deploy to Production

For production deployment, consider:
- **Vercel + Pusher**: Use Pusher Channels for WebSocket alternative
- **AWS GameLift**: Professional game server hosting
- **Socket.io**: More features than plain WebSockets

## Network Messages

The game uses these message types:

- `join`: Player joins the game
- `leave`: Player leaves
- `move`: Position/rotation updates
- `shoot`: Weapon fired
- `hit`: Player hit another player
- `death`: Player eliminated
- `player_list`: Current players in lobby

## Features Implemented

- ✅ Network manager with auto-reconnect
- ✅ AI bot system for offline/practice mode
- ✅ Player position synchronization
- ✅ Shooting and damage system
- ✅ Lobby system (UI component ready)
- ✅ Graceful fallback to offline mode

## Next Steps for Full Multiplayer

1. Deploy WebSocket server
2. Add authentication/player accounts
3. Implement matchmaking system
4. Add anti-cheat measures
5. Server-authoritative game logic
6. Lag compensation and prediction
