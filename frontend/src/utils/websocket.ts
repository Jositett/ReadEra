import { io, Socket } from 'socket.io-client';

interface WebSocketConfig {
  url: string;
  token?: string;
  autoReconnect?: boolean;
  maxReconnectAttempts?: number;
  reconnectDelay?: number;
}

interface ConnectionState {
  isConnected: boolean;
  reconnectAttempts: number;
  lastError?: string;
}

export class StableWebSocket {
  private socket: Socket | null = null;
  private config: Required<WebSocketConfig>;
  private state: ConnectionState = {
    isConnected: false,
    reconnectAttempts: 0
  };
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private eventListeners = new Map<string, Function[]>();

  constructor(config: WebSocketConfig) {
    this.config = {
      autoReconnect: true,
      maxReconnectAttempts: 5,
      reconnectDelay: 2000,
      ...config
    };
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        // Clean up existing socket
        if (this.socket) {
          this.socket.disconnect();
          this.socket = null;
        }

        this.socket = io(this.config.url, {
          auth: {
            token: this.config.token
          },
          transports: ['websocket', 'polling'],
          timeout: 45000,
          reconnection: false, // Handle reconnection manually
          forceNew: true,
          path: '/socket.io/',
          upgrade: true,
          rememberUpgrade: true
        });

        this.setupEventHandlers();
        
        this.socket.on('connect', () => {
          this.state.isConnected = true;
          this.state.reconnectAttempts = 0;
          this.state.lastError = undefined;
          this.startHeartbeat();
          console.log('WebSocket connected successfully');
          resolve();
        });

        this.socket.on('connect_error', (error) => {
          this.state.lastError = error.message;
          console.error('WebSocket connection error:', error);
          
          if (this.state.reconnectAttempts === 0) {
            reject(error);
          }
          
          this.handleReconnection();
        });

      } catch (error) {
        this.state.lastError = error instanceof Error ? error.message : String(error);
        reject(error);
      }
    });
  }

  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on('disconnect', (reason) => {
      this.state.isConnected = false;
      this.stopHeartbeat();
      console.log('WebSocket disconnected:', reason);
      
      if (reason === 'io server disconnect') {
        // Server initiated disconnect, don't reconnect
        return;
      }
      
      this.handleReconnection();
    });

    this.socket.on('connection-ack', (data) => {
      console.log('Connection acknowledged:', data);
    });

    this.socket.on('heartbeat-ack', () => {
      // Heartbeat acknowledged
    });

    this.socket.on('connection-timeout', () => {
      console.warn('Connection timeout detected');
      this.handleReconnection();
    });

    this.socket.on('connection-recovered', () => {
      console.log('Connection recovered');
      this.state.isConnected = true;
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
      this.state.lastError = error.message;
    });
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.connected) {
        this.socket.emit('heartbeat');
      }
    }, 15000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private handleReconnection(): void {
    if (!this.config.autoReconnect || 
        this.state.reconnectAttempts >= this.config.maxReconnectAttempts) {
      console.error(`Max reconnection attempts reached (${this.config.maxReconnectAttempts})`);
      this.state.lastError = 'Max reconnection attempts reached';
      return;
    }

    this.state.reconnectAttempts++;
    const delay = Math.min(
      this.config.reconnectDelay * Math.pow(2, this.state.reconnectAttempts - 1),
      30000 // Max 30 seconds
    );
    
    console.log(`Attempting reconnection ${this.state.reconnectAttempts}/${this.config.maxReconnectAttempts} in ${delay}ms`);
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }
    
    this.reconnectTimeout = setTimeout(() => {
      if (this.socket && !this.socket.connected) {
        this.socket.emit('reconnect-attempt', { 
          attempt: this.state.reconnectAttempts 
        });
      }
      
      this.connect().catch((error) => {
        console.error(`Reconnection attempt ${this.state.reconnectAttempts} failed:`, error);
        // Will try again if under max attempts
      });
    }, delay);
  }

  on(event: string, callback: Function): void {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event)!.push(callback);
    this.socket?.on(event, callback as any);
  }

  off(event: string, callback?: Function): void {
    if (callback) {
      const listeners = this.eventListeners.get(event) || [];
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
      this.socket?.off(event, callback as any);
    } else {
      this.eventListeners.delete(event);
      this.socket?.removeAllListeners(event);
    }
  }

  emit(event: string, data?: any): void {
    if (this.socket?.connected) {
      this.socket.emit(event, data);
    } else {
      console.warn(`Cannot emit ${event}: socket not connected (state: ${this.state.isConnected})`);
      // Attempt reconnection if auto-reconnect is enabled
      if (this.config.autoReconnect && this.state.reconnectAttempts < this.config.maxReconnectAttempts) {
        this.handleReconnection();
      }
    }
  }

  joinReadingSession(contentId: string): void {
    this.emit('join-reading-session', contentId);
  }

  leaveReadingSession(contentId: string): void {
    this.emit('leave-reading-session', contentId);
  }

  updateProgress(contentId: string, progress: number, position?: string): void {
    this.emit('progress-update', { contentId, progress, position });
  }

  createHighlight(data: {
    contentId: string;
    highlightId: string;
    text: string;
    color: string;
    position: Record<string, unknown>;
  }): void {
    this.emit('highlight-created', data);
  }

  startTyping(contentId: string): void {
    this.emit('typing-start', contentId);
  }

  stopTyping(contentId: string): void {
    this.emit('typing-stop', contentId);
  }

  ping(): void {
    this.emit('ping');
  }

  getConnectionState(): ConnectionState {
    return { ...this.state };
  }

  isConnected(): boolean {
    return this.state.isConnected && this.socket?.connected === true;
  }

  disconnect(): void {
    this.stopHeartbeat();
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    this.socket?.disconnect();
    this.socket = null;
    this.state.isConnected = false;
  }
}

// Singleton instance for global use
let globalWebSocket: StableWebSocket | null = null;

export const createWebSocket = (config: WebSocketConfig): StableWebSocket => {
  if (globalWebSocket) {
    globalWebSocket.disconnect();
  }
  
  globalWebSocket = new StableWebSocket(config);
  return globalWebSocket;
};

export const getWebSocket = (): StableWebSocket | null => {
  return globalWebSocket;
};