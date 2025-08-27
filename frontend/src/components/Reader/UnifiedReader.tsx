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
  const [socket, setSocket] = useState<Socket | null>(null)
  const [presence, setPresence] = useState<number>(0)
  const [participants, setParticipants] = useState<{ userId: string; username: string }[]>([])

  // TODO: Implement WebSocket/Socket.IO server setup
  // Temporarily disabled to prevent connection errors
  useEffect(() => {
    // WebSocket functionality disabled until server implementation
  }, [content.id])

  useEffect(() => {
    const handleScroll = () => {
      const scrollPercent = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
      updateProgress(Math.min(scrollPercent, 100))
      // TODO: Emit progress update via WebSocket when implemented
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
  }, [updateProgress, socket, content.id])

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
              // TODO: Broadcast highlight via WebSocket when implemented
            }}
          />
        )}
      </div>
    </div>
  )
}