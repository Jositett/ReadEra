import { Server } from 'socket.io';
import { createServer } from 'http';
import { io as Client, Socket as ClientSocket } from 'socket.io-client';

describe('WebSocket Configuration', () => {
  let httpServer: any;
  let io: Server;
  let clientSocket: ClientSocket;
  let serverSocket: any;
  let port: number;

  beforeAll((done) => {
    httpServer = createServer();
    io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      },
      path: '/socket.io/',
      pingTimeout: 60000,
      pingInterval: 25000,
      transports: ['websocket', 'polling']
    });

    httpServer.listen(0, () => { // Use port 0 for random available port
      port = (httpServer.address() as any).port;
      clientSocket = Client(`http://localhost:${port}`, {
        path: '/socket.io/',
        transports: ['websocket'],
        timeout: 5000
      });

      io.on('connection', (socket) => {
        serverSocket = socket;
        socket.data = {
          userId: 'test-user',
          username: 'Test User',
          lastHeartbeat: Date.now(),
          reconnectAttempts: 0
        };
      });

      clientSocket.on('connect', done);
    });
  });

  afterAll((done) => {
    if (clientSocket) {
      clientSocket.disconnect();
    }
    if (io) {
      io.close();
    }
    if (httpServer) {
      httpServer.close(done);
    } else {
      done();
    }
  });

  test('should connect successfully', () => {
    expect(clientSocket.connected).toBe(true);
    expect(port).toBeGreaterThan(0);
  });

  test('should handle join-reading-session', (done) => {
    const contentId = 'test-content-123';
    
    clientSocket.once('room-joined', (data) => {
      expect(data.contentId).toBe(contentId);
      expect(data.participantCount).toBe(1);
      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('string');
      done();
    });

    serverSocket.once('join-reading-session', async (receivedContentId: string) => {
      expect(receivedContentId).toBe(contentId);
      expect(typeof receivedContentId).toBe('string');
      
      await serverSocket.join(`content-${receivedContentId}`);
      serverSocket.emit('room-joined', {
        contentId: receivedContentId,
        participantCount: 1,
        timestamp: new Date().toISOString()
      });
    });

    clientSocket.emit('join-reading-session', contentId);
  });

  test('should handle progress updates', (done) => {
    const progressData = {
      contentId: 'test-content-123',
      progress: 50,
      position: 'chapter-1'
    };

    clientSocket.once('user-progress', (data) => {
      expect(data.progress).toBe(50);
      expect(data.position).toBe('chapter-1');
      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('string');
      expect(data.userId).toBe('test-user');
      done();
    });

    serverSocket.once('progress-update', (data: any) => {
      expect(data.contentId).toBe(progressData.contentId);
      expect(data.progress).toBe(progressData.progress);
      expect(data.position).toBe(progressData.position);
      
      serverSocket.emit('user-progress', {
        userId: 'test-user',
        username: 'Test User',
        progress: Math.min(100, Math.max(0, data.progress)),
        position: data.position,
        timestamp: new Date().toISOString(),
        socketId: serverSocket.id
      });
    });

    clientSocket.emit('progress-update', progressData);
  });

  test('should handle typing indicators', (done) => {
    const contentId = 'test-content-123';

    clientSocket.once('user-typing', (data) => {
      expect(data.isTyping).toBe(true);
      expect(data.userId).toBe('test-user');
      expect(data.username).toBe('Test User');
      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('string');
      done();
    });

    serverSocket.once('typing-start', (receivedContentId: string) => {
      expect(receivedContentId).toBe(contentId);
      expect(typeof receivedContentId).toBe('string');
      
      serverSocket.emit('user-typing', {
        userId: 'test-user',
        username: 'Test User',
        isTyping: true,
        timestamp: new Date().toISOString(),
        socketId: serverSocket.id
      });
    });

    clientSocket.emit('typing-start', contentId);
  });

  test('should handle heartbeat', (done) => {
    clientSocket.once('heartbeat-ack', (data) => {
      expect(data.timestamp).toBeDefined();
      expect(typeof data.timestamp).toBe('number');
      expect(data.timestamp).toBeGreaterThan(0);
      done();
    });

    serverSocket.once('heartbeat', () => {
      serverSocket.emit('heartbeat-ack', { 
        timestamp: Date.now() 
      });
    });

    clientSocket.emit('heartbeat');
  });

  test('should handle connection acknowledgment', (done) => {
    clientSocket.once('connection-ack', (data) => {
      expect(data.socketId).toBeDefined();
      expect(data.userId).toBe('test-user');
      expect(data.timestamp).toBeDefined();
      expect(data.reconnectAttempts).toBe(0);
      expect(typeof data.timestamp).toBe('number');
      done();
    });

    serverSocket.emit('connection-ack', {
      socketId: serverSocket.id,
      userId: 'test-user',
      timestamp: Date.now(),
      reconnectAttempts: 0
    });
  });

  test('should validate data types in events', () => {
    expect(serverSocket.id).toBeDefined();
    expect(typeof serverSocket.id).toBe('string');
    expect(serverSocket.data).toBeDefined();
    expect(serverSocket.data.userId).toBe('test-user');
    expect(serverSocket.data.username).toBe('Test User');
  });
});