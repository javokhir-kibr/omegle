const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static(path.join(__dirname, 'public')));

// Store connected users
let waitingUsers = [];
let activePairs = new Map();

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // User joins the waiting queue
  socket.on('ready-to-connect', () => {
    if (waitingUsers.length > 0) {
      // Match with waiting user
      const otherUserSocket = waitingUsers.shift();
      const pair = {
        user1: socket.id,
        user2: otherUserSocket.id
      };
      
      activePairs.set(socket.id, pair);
      activePairs.set(otherUserSocket.id, pair);
      
      // Notify both users
      socket.emit('user-found', { peerId: otherUserSocket.id });
      otherUserSocket.emit('user-found', { peerId: socket.id });
      
      console.log('Users matched:', socket.id, 'with', otherUserSocket.id);
    } else {
      // Add to waiting queue
      waitingUsers.push(socket);
      socket.emit('waiting', { message: 'Waiting for another user...' });
      console.log('User added to queue:', socket.id);
    }
  });

  // Handle WebRTC signaling
  socket.on('offer', (data) => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('offer', {
        offer: data.offer,
        from: socket.id
      });
    }
  });

  socket.on('answer', (data) => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('answer', {
        answer: data.answer,
        from: socket.id
      });
    }
  });

  socket.on('ice-candidate', (data) => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('ice-candidate', {
        candidate: data.candidate,
        from: socket.id
      });
    }
  });

  // Handle chat messages
  socket.on('message', (data) => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('message', {
        text: data.text,
        from: socket.id
      });
    }
  });

  // Handle next button (skip user)
  socket.on('skip', () => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('user-skipped');
      
      activePairs.delete(socket.id);
      activePairs.delete(otherUserId);
      
      // Reset connection for current user
      socket.emit('connection-reset');
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    const pair = activePairs.get(socket.id);
    if (pair) {
      const otherUserId = pair.user1 === socket.id ? pair.user2 : pair.user1;
      io.to(otherUserId).emit('user-disconnected');
      
      activePairs.delete(socket.id);
      activePairs.delete(otherUserId);
    }

    // Remove from waiting queue
    waitingUsers = waitingUsers.filter(user => user.id !== socket.id);
    
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Meet Online server running on port ${PORT}`);
});
