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
        query: { contentId, userId, userName },
        auth: { token: getAuthToken() },
        forceNew: false,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 3
      })

    const socket = socketRef.current

    // Connection events
    socket.on('connect', () => {
      setIsConnected(true)
      socket.emit('join-document', { contentId, userId, userName })
    })

    socket.on('disconnect', () => {
      setIsConnected(false)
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

  const createVersion = async (changes: string) => {
    try {
      const { apiClient } = await import('@/lib/api')
      await apiClient.post(`/api/content/${contentId}/versions`, {
        changes,
        userId
      })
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