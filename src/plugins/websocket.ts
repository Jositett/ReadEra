import { FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import fp from 'fastify-plugin';
import { verifyToken } from '../utils/jwt';

interface SocketData {
  userId: string;
  username: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    io: Server;
  }
}

async function websocketPlugin(fastify: FastifyInstance) {
  const io = new Server(fastify.server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:3000',
      credentials: true,
    },
    // Connection settings to prevent spam
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 10000,
    maxHttpBufferSize: 1e6,
  });

  // Track connections to prevent spam
  const connectionTracker = new Map<string, number>();

  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const clientIP = socket.handshake.address;
      const now = Date.now();
      
      // Rate limiting: max 5 connections per IP per minute
      const lastConnection = connectionTracker.get(clientIP);
      if (lastConnection && (now - lastConnection) < 12000) { // 12 seconds between connections
        return next(new Error('Connection rate limit exceeded'));
      }
      connectionTracker.set(clientIP, now);
      
      // Try to get token from auth or query params
      const token = socket.handshake.auth.token || socket.handshake.query.token;
      
      if (!token) {
        // Allow connection without auth for now, set anonymous user
        socket.data = {
          userId: 'anonymous',
          username: 'Anonymous User',
        } as SocketData;
        return next();
      }

      const payload = verifyToken(token as string);
      socket.data = {
        userId: payload.id,
        username: payload.username || payload.email,
      } as SocketData;

      next();
    } catch (error) {
      // Allow connection but mark as anonymous
      socket.data = {
        userId: 'anonymous',
        username: 'Anonymous User',
      } as SocketData;
      next();
    }
  });

  io.on('connection', (socket) => {
    const { userId, username } = socket.data as SocketData;
    
    // Only log connections in production or for non-anonymous users
    if (process.env.NODE_ENV === 'production' || userId !== 'anonymous') {
      fastify.log.info(`User ${username} connected`);
    }

    // Join reading session
    socket.on('join-reading-session', (contentId: string) => {
      socket.join(`content-${contentId}`);
      socket.to(`content-${contentId}`).emit('user-joined', {
        userId,
        username,
        timestamp: new Date(),
      });
    });

    // Leave reading session
    socket.on('leave-reading-session', (contentId: string) => {
      socket.leave(`content-${contentId}`);
      socket.to(`content-${contentId}`).emit('user-left', {
        userId,
        username,
        timestamp: new Date(),
      });
    });

    // Real-time progress updates
    socket.on('progress-update', (data: {
      contentId: string;
      progress: number;
      position?: string;
    }) => {
      socket.to(`content-${data.contentId}`).emit('user-progress', {
        userId,
        username,
        progress: data.progress,
        position: data.position,
        timestamp: new Date(),
      });
    });

    // Real-time highlights
    socket.on('highlight-created', (data: {
      contentId: string;
      highlightId: string;
      text: string;
      color: string;
      position: Record<string, unknown>;
    }) => {
      socket.to(`content-${data.contentId}`).emit('new-highlight', {
        userId,
        username,
        ...data,
        timestamp: new Date(),
      });
    });

    // Typing indicators for collaborative notes
    socket.on('typing-start', (contentId: string) => {
      socket.to(`content-${contentId}`).emit('user-typing', {
        userId,
        username,
        isTyping: true,
      });
    });

    socket.on('typing-stop', (contentId: string) => {
      socket.to(`content-${contentId}`).emit('user-typing', {
        userId,
        username,
        isTyping: false,
      });
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      // Only log disconnections in production or for non-anonymous users
      if (process.env.NODE_ENV === 'production' || userId !== 'anonymous') {
        fastify.log.info(`User ${username} disconnected`);
      }
    });
  });

  fastify.decorate('io', io);
}

export default fp(websocketPlugin, {
  name: 'websocket',
});