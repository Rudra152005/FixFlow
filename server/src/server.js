import http from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app.js';
import env, { getAllowedOrigins, validateRequiredEnv } from './config/env.js';
import connectDB from './config/db.js';
import { setSocketServer } from './services/notificationService.js';

const startServer = async () => {
  validateRequiredEnv();
  await connectDB();

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: getAllowedOrigins(),
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Unauthorized socket connection'));
    }
    try {
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.id;
      return next();
    } catch {
      return next(new Error('Invalid socket token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);
  });

  setSocketServer(io);

  server.listen(env.port, () => {
    console.log(`FixFlow server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
};

startServer().catch((error) => {
  console.error('Failed to start FixFlow server:', error.message);
  process.exit(1);
});
