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
  });

  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const payload = verifyToken(token);
      socket.data = {
        userId: payload.id,
        username: payload.email,
      } as SocketData;

      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const { userId, username } = socket.data as SocketData;
    
    fastify.log.info(`User ${username} connected`);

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
      fastify.log.info(`User ${username} disconnected`);
    });
  });

  fastify.decorate('io', io);
}

export default fp(websocketPlugin, {
  name: 'websocket',
});