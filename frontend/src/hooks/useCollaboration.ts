import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'

interface CollaborationUser {
  id: string
  name: string
  avatar?: string
  cursor?: { line: number; column: number }
  color: string
}

interface UseCollaborationOptions {
  contentId: string
  userId: string
  userName: string
  onContentChange?: (content: any) => void
  enabled?: boolean
}

export function useCollaboration({
  contentId,
  userId,
  userName,
  onContentChange,
  enabled = true
}: UseCollaborationOptions) {
  const socketRef = useRef<Socket | null>(null)
  const [connectedUsers, setConnectedUsers] = useState<CollaborationUser[]>([])
  const [isConnected, setIsConnected] = useState(false)

  useEffect(() => {
    if (!enabled || !contentId) return

    // Debounce connection to prevent spam
    const timer = setTimeout(() => {
      // Get auth token for WebSocket
      const getAuthToken = () => {
        if (typeof window === 'undefined') return null
        return localStorage.getItem('accessToken')
      }

      // Initialize socket connection
      socketRef.current = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', {
        auth: { token: getAuthToken() },
        forceNew: false,
        reconnection: true,
        // Use a conservative backoff strategy. Don't force websocket-only here to
        // allow environments where websocket upgrades are blocked (proxies/nginx).
        reconnectionDelay: 1000,
        reconnectionDelayMax: 30000,
        reconnectionAttempts: 10,
        randomizationFactor: 0.5,
      })

    const socket = socketRef.current

    // Connection events
    socket.on('connect', () => {
      setIsConnected(true)
      socket.emit('join-reading-session', contentId)
    })

    socket.on('disconnect', (reason: any) => {
      setIsConnected(false)
      console.warn('[useCollaboration] socket disconnected:', reason)
    })

    // Diagnostic / resilience handlers
    socket.on('connect_error', (err: any) => {
      console.warn('[useCollaboration] connect_error', err && (err.message || err))
    })

    socket.on('reconnect_attempt', (attempt: number) => {
      console.info('[useCollaboration] reconnect_attempt', attempt)
    })

    socket.on('reconnect_failed', () => {
      console.warn('[useCollaboration] reconnect_failed')
    })

    // Collaboration events
    socket.on('user-joined', (user: CollaborationUser) => {
      setConnectedUsers(prev => [...prev.filter(u => u.id !== user.id), user])
    })

    socket.on('user-left', (userId: string) => {
      setConnectedUsers(prev => prev.filter(u => u.id !== userId))
    })

    socket.on('users-list', (users: CollaborationUser[]) => {
      setConnectedUsers(users.filter(u => u.id !== userId))
    })

    socket.on('content-changed', (data: any) => {
      onContentChange?.(data)
    })

    socket.on('cursor-moved', ({ userId: cursorUserId, cursor }: any) => {
      setConnectedUsers(prev =>
        prev.map(user =>
          user.id === cursorUserId ? { ...user, cursor } : user
        )
      )
    })

    }, 500) // 500ms debounce

    return () => {
      clearTimeout(timer)
      if (socketRef.current) {
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [contentId, userId, userName, enabled, onContentChange])

  const broadcastChange = (content: any) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('content-change', {
        contentId,
        userId,
        content,
        timestamp: Date.now()
      })
    }
  }

  const broadcastCursor = (cursor: { line: number; column: number }) => {
    if (socketRef.current && isConnected) {
      socketRef.current.emit('cursor-move', {
        contentId,
        userId,
        cursor,
        timestamp: Date.now()
      })
    }
  }

  const createVersion = async (description: string) => {
    try {
      const { apiClient } = await import('@/lib/api')
      await apiClient.createVersion(contentId, description)
    } catch (error) {
      console.error('Failed to create version:', error)
    }
  }

  return {
    connectedUsers,
    isConnected,
    broadcastChange,
    broadcastCursor,
    createVersion
  }
}