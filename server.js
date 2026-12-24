const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

let waitingQueue = [];

const icebreakers = [
  "What's an unpopular opinion you'll defend forever?",
  "If you could teleport anywhere for the next 2 hours, where are you going?",
  "What's a movie, book, or song that permanently rewired your brain?",
  "What's the weirdest rabbit hole you've gone down at 2 AM?",
  "If your life had a background soundtrack right now, what genre is playing?",
  "What's a small thing that instantly makes your day better?",
  "Would you rather know every language or master every instrument?",
  "What's something you were obsessed with as a kid that still holds up?"
];

function broadcastOnlineCount() {
  io.emit('online_count', io.engine.clientsCount);
}

function leaveCurrentRoom(socket) {
  waitingQueue = waitingQueue.filter(user => user.socket.id !== socket.id);
  if (socket.roomId) {
    socket.to(socket.roomId).emit('partner_left');
    socket.leave(socket.roomId);
    socket.roomId = null;
  }
}

io.on('connection', (socket) => {
  broadcastOnlineCount();

  socket.on('find_twinn', (interests) => {
    leaveCurrentRoom(socket);

    const cleanInterests = [...new Set(
      interests.map(i => i.trim().toLowerCase()).filter(Boolean)
    )];
    socket.interests = cleanInterests;

    // Look for a waiting user with at least one matching interest
    const matchIndex = waitingQueue.findIndex(user =>
      user.socket.id !== socket.id &&
      user.interests.some(interest => cleanInterests.includes(interest))
    );

    if (matchIndex !== -1) {
      const partner = waitingQueue.splice(matchIndex, 1)[0];
      const roomId = `${socket.id}#${partner.socket.id}`;
      const shared = cleanInterests.filter(i => partner.interests.includes(i));

      const maxLen = Math.max(cleanInterests.length, partner.interests.length, 1);
      const compatibility = Math.min(100, Math.round(45 + (shared.length / maxLen) * 55));

      socket.join(roomId);
      partner.socket.join(roomId);

      socket.roomId = roomId;
      partner.socket.roomId = roomId;

      io.to(roomId).emit('matched', {
        roomId,
        sharedInterests: shared,
        compatibility
      });
    } else {
      waitingQueue.push({ socket, interests: cleanInterests });
      socket.emit('waiting');
    }
  });

  socket.on('send_message', (message) => {
    if (socket.roomId) {
      socket.to(socket.roomId).emit('receive_message', message);
    }
  });

  socket.on('typing', () => {
    if (socket.roomId) socket.to(socket.roomId).emit('partner_typing');
  });

  socket.on('stop_typing', () => {
    if (socket.roomId) socket.to(socket.roomId).emit('partner_stop_typing');
  });

  socket.on('send_icebreaker', () => {
    if (socket.roomId) {
      const prompt = icebreakers[Math.floor(Math.random() * icebreakers.length)];
      io.to(socket.roomId).emit('icebreaker', prompt);
    }
  });

  socket.on('send_reaction', (emoji) => {
    if (socket.roomId) {
      io.to(socket.roomId).emit('receive_reaction', emoji);
    }
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
    broadcastOnlineCount();
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Meet Your Twinn running on port ${PORT}`);
});