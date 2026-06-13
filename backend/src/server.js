require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const registerChatHandlers = require('./socket/chatHandler');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
  pingTimeout: 60000,
});

// Make io accessible to route handlers for real-time job notifications
app.set('io', io);

registerChatHandlers(io);

(async () => {
  await connectDB();
  connectRedis();

  server.listen(PORT, () => {
    console.log(`Getit server running on port ${PORT}`);
  });
})();
