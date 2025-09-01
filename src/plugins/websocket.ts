import { FastifyInstance } from 'fastify';
import { Server } from 'socket.io';
import fp from 'fastify-plugin';
import { verifyToken } from '../utils/jwt';

interface SocketData {
  userId: string;
  username: string;
  lastHeartbeat: number;
  reconnectAttempts: number;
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
      methods: ['GET', 'POST']
    },
    // Enhanced connection stability settings
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 30000,
    maxHttpBufferSize: 1e6,
    transports: ['websocket', 'polling'],
    allowEIO3: true,
    connectTimeout: 45000,
    // Add path for socket.io
    path: '/socket.io/'
  });

  // Enhanced connection tracking
  const connectionTracker = new Map<string, { 
    count: number; 
    lastLogAt: number | null;
    lastHeartbeat: number;
    reconnectAttempts: number;
  }>();
  const LOG_INTERVAL_MS = 10_000;
  const HEARTBEAT_INTERVAL = 15000;

  // Heartbeat monitoring for connection health
  const heartbeatInterval = setInterval(() => {
    const now = Date.now();
    io.sockets.sockets.forEach((socket) => {
      const lastHeartbeat = (socket.data as SocketData)?.lastHeartbeat || now;
      if (now - lastHeartbeat > HEARTBEAT_INTERVAL * 2) {
        fastify.log.warn(`Stale connection detected for socket ${socket.id}`);
        socket.disconnect(true);
      }
    });
  }, HEARTBEAT_INTERVAL);

  // Cleanup on server shutdown
  fastify.addHook('onClose', async () => {
    clearInterval(heartbeatInterval);
    io.close();
  });

  // Enhanced authentication with connection stability
  io.use(async (socket, next) => {
    try {
      socket.data = {
        userId: 'anonymous',
        username: 'Anonymous User',
        lastHeartbeat: Date.now(),
        reconnectAttempts: 0,
      } as SocketData;
      
      const token = socket.handshake.auth?.token || 
                   socket.handshake.query?.token ||
                   (socket.handshake.headers?.authorization as string)?.replace('Bearer ', '');
      
      if (token && typeof token === 'string') {
        try {
          const payload = verifyToken(token);
          socket.data = {
            ...socket.data,
            userId: payload.id,
            username: payload.username || payload.email,
          };
        } catch (tokenError) {
          fastify.log.debug(`Invalid token for socket ${socket.id}`);
        }
      }

      next();
    } catch (error) {
      fastify.log.error(`Socket authentication error: ${error}`);
      socket.data = {
        userId: 'anonymous',
        username: 'Anonymous User',
        lastHeartbeat: Date.now(),
        reconnectAttempts: 0,
      };
      next();
    }
  });

  io.on('connection', (socket) => {
    const socketData = socket.data as SocketData;
    const { userId, username } = socketData;

    // Update connection tracker
    const key = userId || 'anonymous';
    const now = Date.now();
    const prev = connectionTracker.get(key) || { 
      count: 0, 
      lastLogAt: null, 
      lastHeartbeat: now,
      reconnectAttempts: 0
    };
    prev.count += 1;
    prev.lastHeartbeat = now;
    connectionTracker.set(key, prev);

    const shouldLog = (process.env.NODE_ENV === 'production' || userId !== 'anonymous') &&
      (prev.lastLogAt === null || now - prev.lastLogAt > LOG_INTERVAL_MS || prev.count === 1);

    if (shouldLog) {
      fastify.log.info(`User ${username} connected (attempts: ${prev.reconnectAttempts})`);
      prev.lastLogAt = now;
      connectionTracker.set(key, prev);
    }

    // Send connection acknowledgment
    socket.emit('connection-ack', {
      socketId: socket.id,
      userId,
      timestamp: now,
      reconnectAttempts: prev.reconnectAttempts
    });

    // Heartbeat handler
    socket.on('heartbeat', () => {
      socketData.lastHeartbeat = Date.now();
      socket.emit('heartbeat-ack', { timestamp: socketData.lastHeartbeat });
    });

    // Connection recovery handler
    socket.on('reconnect-attempt', (data: { attempt: number }) => {
      const tracker = connectionTracker.get(key);
      if (tracker) {
        tracker.reconnectAttempts = data.attempt;
        connectionTracker.set(key, tracker);
      }
      fastify.log.info(`Reconnection attempt ${data.attempt} for user ${username}`);
    });

    // Enhanced room management
    socket.on('join-reading-session', async (contentId: string) => {
      if (!contentId || typeof contentId !== 'string') {
        socket.emit('error', { message: 'Invalid content ID' });
        return;
      }
      
      try {
        await socket.join(`content-${contentId}`);
        socket.to(`content-${contentId}`).emit('user-joined', {
          userId,
          username,
          contentId,
          timestamp: new Date().toISOString(),
          socketId: socket.id
        });
        
        const room = io.sockets.adapter.rooms.get(`content-${contentId}`);
        socket.emit('room-joined', {
          contentId,
          participantCount: room?.size || 1,
          timestamp: new Date().toISOString()
        });
        
        fastify.log.debug(`User ${username} joined reading session for content ${contentId}`);
      } catch (error) {
        fastify.log.error(`Error joining reading session: ${error instanceof Error ? error.message : String(error)}`);
        socket.emit('error', { message: 'Failed to join reading session' });
      }
    });

    socket.on('leave-reading-session', async (contentId: string) => {
      if (!contentId || typeof contentId !== 'string') {
        socket.emit('error', { message: 'Invalid content ID' });
        return;
      }
      
      try {
        await socket.leave(`content-${contentId}`);
        socket.to(`content-${contentId}`).emit('user-left', {
          userId,
          username,
          contentId,
          timestamp: new Date().toISOString(),
          socketId: socket.id
        });
        
        const room = io.sockets.adapter.rooms.get(`content-${contentId}`);
        socket.to(`content-${contentId}`).emit('room-updated', {
          contentId,
          participantCount: room?.size || 0,
          timestamp: new Date().toISOString()
        });
        
        fastify.log.debug(`User ${username} left reading session for content ${contentId}`);
      } catch (error) {
        fastify.log.error(`Error leaving reading session: ${error instanceof Error ? error.message : String(error)}`);
      }
    });

    // Enhanced progress updates with validation
    socket.on('progress-update', (data: {
      contentId: string;
      progress: number;
      position?: string;
    }) => {
      if (!data.contentId || typeof data.progress !== 'number' || 
          data.progress < 0 || data.progress > 100) {
        socket.emit('error', { message: 'Invalid progress data' });
        return;
      }
      
      socket.to(`content-${data.contentId}`).emit('user-progress', {
        userId,
        username,
        progress: Math.min(100, Math.max(0, data.progress)),
        position: data.position,
        timestamp: new Date().toISOString(),
        socketId: socket.id
      });
    });

    // Enhanced highlights with validation
    socket.on('highlight-created', (data: {
      contentId: string;
      highlightId: string;
      text: string;
      color: string;
      position: Record<string, unknown>;
    }) => {
      if (!data.contentId || !data.highlightId || !data.text || 
          data.text.length > 1000) {
        socket.emit('error', { message: 'Invalid highlight data' });
        return;
      }
      
      socket.to(`content-${data.contentId}`).emit('new-highlight', {
        userId,
        username,
        ...data,
        timestamp: new Date().toISOString(),
        socketId: socket.id
      });
    });

    // Enhanced typing indicators with debouncing
    let typingTimeout: NodeJS.Timeout | null = null;
    
    socket.on('typing-start', (contentId: string) => {
      if (!contentId) return;
      
      socket.to(`content-${contentId}`).emit('user-typing', {
        userId,
        username,
        isTyping: true,
        timestamp: new Date().toISOString(),
        socketId: socket.id
      });
      
      if (typingTimeout) clearTimeout(typingTimeout);
      typingTimeout = setTimeout(() => {
        socket.to(`content-${contentId}`).emit('user-typing', {
          userId,
          username,
          isTyping: false,
          timestamp: new Date().toISOString(),
          socketId: socket.id
        });
      }, 3000);
    });

    socket.on('typing-stop', (contentId: string) => {
      if (!contentId) return;
      
      if (typingTimeout) {
        clearTimeout(typingTimeout);
        typingTimeout = null;
      }
      
      socket.to(`content-${contentId}`).emit('user-typing', {
        userId,
        username,
        isTyping: false,
        timestamp: new Date().toISOString(),
        socketId: socket.id
      });
    });

    // Connection health check
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: Date.now() });
    });

    // Enhanced error handling
    socket.on('error', (error) => {
      fastify.log.error(`Socket error for user ${username}: ${error}`);
      setTimeout(() => {
        if (socket.connected) {
          socket.emit('connection-recovered');
        }
      }, 1000);
    });

    socket.on('connect_timeout', () => {
      fastify.log.warn(`Connection timeout for user ${username}`);
      socket.emit('connection-timeout');
    });

    // Enhanced disconnection handling
    socket.on('disconnect', (reason) => {
      const key = userId || 'anonymous';
      const now = Date.now();
      const prev = connectionTracker.get(key) || { 
        count: 0, 
        lastLogAt: null, 
        lastHeartbeat: now,
        reconnectAttempts: 0
      };
      prev.count = Math.max(0, prev.count - 1);
      connectionTracker.set(key, prev);

      const shouldLog = (process.env.NODE_ENV === 'production' || userId !== 'anonymous') &&
        (prev.lastLogAt === null || now - (prev.lastLogAt || 0) > LOG_INTERVAL_MS || prev.count === 0);

      if (shouldLog) {
        fastify.log.info(`User ${username} disconnected (reason: ${reason})`);
        prev.lastLogAt = now;
        connectionTracker.set(key, prev);
      }

      // Notify other users in the same rooms
      socket.rooms.forEach(room => {
        if (room !== socket.id) {
          socket.to(room).emit('user-disconnected', {
            userId,
            username,
            reason,
            timestamp: now
          });
        }
      });

      // Clean up tracker entry when no more active connections
      if (prev.count === 0) {
        setTimeout(() => {
          const current = connectionTracker.get(key);
          if (current && current.count === 0) {
            connectionTracker.delete(key);
          }
        }, 30000);
      }
    });
  });

  // Server-side connection monitoring
  setInterval(() => {
    const connectedSockets = io.sockets.sockets.size;
    const activeUsers = new Set(Array.from(connectionTracker.keys()).filter(key => {
      const tracker = connectionTracker.get(key);
      return tracker && tracker.count > 0;
    })).size;
    
    if (connectedSockets > 0) {
      fastify.log.debug(`WebSocket Status: ${connectedSockets} sockets, ${activeUsers} active users`);
    }
  }, 60000);

  fastify.decorate('io', io);
}

export default fp(websocketPlugin, {
  name: 'websocket',
});