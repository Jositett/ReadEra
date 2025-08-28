'use client'

import { useState, useEffect } from 'react'
import { ProgressBar } from './ProgressBar'
import { HighlightTool } from './HighlightTool'
import { ReaderSettings } from './ReaderSettings'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { io, Socket } from 'socket.io-client'

interface Content {
  id: string
  title: string
  content: string
  author: { username: string }
  estimatedTime: number
  contentType: string
}

interface UnifiedReaderProps {
  content: Content
}

export function UnifiedReader({ content }: UnifiedReaderProps) {
  const { progress, updateProgress } = useReadingProgress(content.id)
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [fontSize, setFontSize] = useState(16)
  const [lineHeight, setLineHeight] = useState(1.6)
  const [theme, setTheme] = useState('light')
  const socketRef = useRef<Socket | null>(null)
  const [presence, setPresence] = useState<number>(0)
  const [participants, setParticipants] = useState<{ userId: string; username: string }[]>([])

  // WebSocket functionality for real-time collaboration
  useEffect(() => {
    // Debounce connection to prevent spam in development
    const timer = setTimeout(() => {
      const getAuthToken = () => {
        if (typeof window === 'undefined') return null
        return localStorage.getItem('accessToken')
      }

      const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000', {
        auth: { token: getAuthToken() },
        forceNew: false,
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionAttempts: 3
      })
      
      socket.emit('join-reading-session', content.id)
      
      socket.on('user-joined', (data) => {
        setParticipants(prev => [...prev.filter(p => p.userId !== data.userId), data])
        setPresence(prev => prev + 1)
      })
      
      socket.on('user-left', (data) => {
        setParticipants(prev => prev.filter(p => p.userId !== data.userId))
        setPresence(prev => Math.max(0, prev - 1))
      })
      
      // Store socket reference for cleanup
      socketRef.current = socket
    }, 500) // 500ms debounce
    
    return () => {
      clearTimeout(timer)
      if (socketRef.current) {
        socketRef.current.emit('leave-reading-session', content.id)
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [content.id])

  useEffect(() => {
    const handleScroll = () => {
      const scrollPercent = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
      updateProgress(Math.min(scrollPercent, 100))
      // Emit progress update via WebSocket
      if (socketRef.current) {
        socketRef.current.emit('progress-update', {
          contentId: content.id,
          progress: scrollPercent,
          position: window.scrollY.toString()
        })
      }
    }

    const handleSelection = () => {
      const selection = window.getSelection()
      if (selection && selection.toString().trim()) {
        const range = selection.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        setSelectedText(selection.toString())
        setSelectionPosition({ x: rect.left, y: rect.top })
      } else {
        setSelectedText('')
      }
    }

    window.addEventListener('scroll', handleScroll)
    document.addEventListener('mouseup', handleSelection)
    
    return () => {
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('mouseup', handleSelection)
    }
  }, [updateProgress, content.id])

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      <ProgressBar progress={progress} />
      
      <div className="max-w-4xl mx-auto px-4 py-8">
        <header className="mb-8">
          <h1 className="text-3xl font-bold mb-2">{content.title}</h1>
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span>By {content.author.username}</span>
            <span>•</span>
            <span>{content.estimatedTime} min read</span>
            <span>•</span>
            <span className="capitalize">{content.contentType}</span>
            <span aria-live="polite" title="People reading now" className="ml-auto">{presence} online</span>
          </div>
          {participants.length > 0 && (
            <div className="mt-2 flex -space-x-2">
              {participants.slice(0, 5).map((p) => (
                <div key={p.userId} className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground text-xs border border-white dark:border-gray-800" title={p.username}>
                  {p.username.slice(0, 2).toUpperCase()}
                </div>
              ))}
              {participants.length > 5 && (
                <div className="inline-flex items-center justify-center h-8 w-8 rounded-full bg-gray-200 dark:bg-gray-700 text-xs border border-white dark:border-gray-800" title={`${participants.length - 5} more`}>
                  +{participants.length - 5}
                </div>
              )}
            </div>
          )}
        </header>

        <ReaderSettings
          fontSize={fontSize}
          setFontSize={setFontSize}
          lineHeight={lineHeight}
          setLineHeight={setLineHeight}
          theme={theme}
          setTheme={setTheme}
        />

        <article
          className="prose max-w-none"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: content.content }} />
        </article>

        {selectedText && (
          <HighlightTool
            text={selectedText}
            contentId={content.id}
            position={selectionPosition}
            onHighlight={() => setSelectedText('')}
            onBroadcastHighlight={(payload) => {
              if (socketRef.current) {
                socketRef.current.emit('highlight-created', {
                  contentId: content.id,
                  ...payload
                })
              }
            }}
          />
        )}
      </div>
    </div>
  )
}