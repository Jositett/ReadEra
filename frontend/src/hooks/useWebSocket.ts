import { useEffect, useRef, useState, useCallback } from 'react';
import { StableWebSocket, createWebSocket } from '../utils/websocket';

interface UseWebSocketOptions {
  url?: string;
  token?: string;
  autoConnect?: boolean;
  onConnect?: () => void;
  onDisconnect?: (reason: string) => void;
  onError?: (error: string) => void;
}

interface WebSocketState {
  isConnected: boolean;
  reconnectAttempts: number;
  lastError?: string;
}

export const useWebSocket = (options: UseWebSocketOptions = {}) => {
  const {
    url = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:4000',
    token,
    autoConnect = true,
    onConnect,
    onDisconnect,
    onError
  } = options;

  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    reconnectAttempts: 0
  });

  const socketRef = useRef<StableWebSocket | null>(null);
  const listenersRef = useRef<Map<string, Function[]>>(new Map());

  const connect = useCallback(async () => {
    if (socketRef.current?.isConnected()) {
      console.log('WebSocket already connected');
      return;
    }

    try {
      // Clean up existing socket
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      socketRef.current = createWebSocket({
        url,
        token,
        autoReconnect: true,
        maxReconnectAttempts: 5,
        reconnectDelay: 2000
      });

      // Set up connection state listeners
      socketRef.current.on('connect', () => {
        console.log('WebSocket connected via hook');
        setState(prev => ({ ...prev, isConnected: true, reconnectAttempts: 0, lastError: undefined }));
        onConnect?.();
      });

      socketRef.current.on('disconnect', (reason: string) => {
        console.log('WebSocket disconnected:', reason);
        setState(prev => ({ ...prev, isConnected: false }));
        onDisconnect?.(reason);
      });

      socketRef.current.on('error', (error: any) => {
        const errorMessage = error?.message || String(error);
        console.error('WebSocket error:', errorMessage);
        setState(prev => ({ ...prev, lastError: errorMessage }));
        onError?.(errorMessage);
      });

      socketRef.current.on('connect_error', (error: any) => {
        const errorMessage = error?.message || String(error);
        console.error('WebSocket connection error:', errorMessage);
        setState(prev => ({ ...prev, lastError: errorMessage }));
        onError?.(errorMessage);
      });

      // Re-register all existing listeners
      listenersRef.current.forEach((callbacks, event) => {
        callbacks.forEach(callback => {
          socketRef.current?.on(event, callback);
        });
      });

      await socketRef.current.connect();
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('Failed to connect WebSocket:', errorMessage);
      setState(prev => ({ ...prev, lastError: errorMessage }));
      onError?.(errorMessage);
    }
  }, [url, token, onConnect, onDisconnect, onError]);

  const disconnect = useCallback(() => {
    socketRef.current?.disconnect();
    socketRef.current = null;
    setState({ isConnected: false, reconnectAttempts: 0 });
  }, []);

  const on = useCallback((event: string, callback: Function) => {
    // Store listener for re-registration on reconnect
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, []);
    }
    listenersRef.current.get(event)!.push(callback);

    // Register with current socket
    socketRef.current?.on(event, callback);

    // Return cleanup function
    return () => {
      const listeners = listenersRef.current.get(event) || [];
      const index = listeners.indexOf(callback);
      if (index > -1) {
        listeners.splice(index, 1);
      }
      socketRef.current?.off(event, callback);
    };
  }, []);

  const emit = useCallback((event: string, data?: any) => {
    socketRef.current?.emit(event, data);
  }, []);

  // Auto-connect on mount
  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  // Update state when socket state changes
  useEffect(() => {
    const interval = setInterval(() => {
      if (socketRef.current) {
        const socketState = socketRef.current.getConnectionState();
        setState(prev => {
          if (prev.isConnected !== socketState.isConnected ||
              prev.reconnectAttempts !== socketState.reconnectAttempts ||
              prev.lastError !== socketState.lastError) {
            return socketState;
          }
          return prev;
        });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return {
    ...state,
    connect,
    disconnect,
    on,
    emit,
    socket: socketRef.current
  };
};

// Specialized hooks for common use cases
export const useReadingSession = (contentId: string | null) => {
  const { on, emit, isConnected } = useWebSocket();
  const [participants, setParticipants] = useState<any[]>([]);
  const [userProgress, setUserProgress] = useState<Map<string, any>>(new Map());

  useEffect(() => {
    if (!contentId || !isConnected) return;

    const cleanupFunctions: (() => void)[] = [];

    // Join reading session
    emit('join-reading-session', contentId);

    // Listen for user events
    cleanupFunctions.push(
      on('user-joined', (data: any) => {
        console.log('User joined:', data);
      }),
      on('user-left', (data: any) => {
        console.log('User left:', data);
      }),
      on('user-progress', (data: any) => {
        setUserProgress(prev => new Map(prev.set(data.userId, data)));
      }),
      on('room-joined', (data: any) => {
        console.log('Joined room:', data);
      }),
      on('room-updated', (data: any) => {
        console.log('Room updated:', data);
      })
    );

    return () => {
      emit('leave-reading-session', contentId);
      cleanupFunctions.forEach(cleanup => cleanup());
    };
  }, [contentId, isConnected, on, emit]);

  const updateProgress = useCallback((progress: number, position?: string) => {
    if (contentId) {
      emit('progress-update', { contentId, progress, position });
    }
  }, [contentId, emit]);

  const createHighlight = useCallback((highlightData: {
    highlightId: string;
    text: string;
    color: string;
    position: Record<string, unknown>;
  }) => {
    if (contentId) {
      emit('highlight-created', { contentId, ...highlightData });
    }
  }, [contentId, emit]);

  return {
    participants,
    userProgress: Array.from(userProgress.values()),
    updateProgress,
    createHighlight
  };
};

export const useTypingIndicator = (contentId: string | null) => {
  const { on, emit, isConnected } = useWebSocket();
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!contentId || !isConnected) return;

    const cleanup = on('user-typing', (data: any) => {
      setTypingUsers(prev => {
        const newSet = new Set(prev);
        if (data.isTyping) {
          newSet.add(data.userId);
        } else {
          newSet.delete(data.userId);
        }
        return newSet;
      });
    });

    return cleanup;
  }, [contentId, isConnected, on]);

  const startTyping = useCallback(() => {
    if (!contentId) return;

    emit('typing-start', contentId);

    // Auto-stop typing after 3 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      emit('typing-stop', contentId);
    }, 3000);
  }, [contentId, emit]);

  const stopTyping = useCallback(() => {
    if (!contentId) return;

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }

    emit('typing-stop', contentId);
  }, [contentId, emit]);

  return {
    typingUsers: Array.from(typingUsers),
    startTyping,
    stopTyping
  };
};