'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ProgressBar } from './ProgressBar'
import { HighlightTool } from './HighlightTool'
import { ReaderSettings } from './ReaderSettings'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { io, Socket } from 'socket.io-client'
import { suppressConsoleErrors, cleanImageTags } from '@/lib/errorSuppression'

interface Chapter {
  id: string
  title: string
  body: string
  order: number
  wordCount?: number
  readingTime?: number
}

interface Content {
  id: string
  title: string
  content: string
  author: { username: string }
  estimatedTime: number
  contentType: string
  chapters?: Chapter[]
}

interface UnifiedReaderProps {
  content: Content
}

export function UnifiedReader({ content }: UnifiedReaderProps) {
  const { progress, updateProgress } = useReadingProgress(content.id)
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [theme, setTheme] = useState('light')
  
  // Save theme to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('readerTheme', theme)
  }, [theme])
  const [typography, setTypography] = useState({
    fontSize: 16,
    lineHeight: 1.6,
    fontFamily: 'Inter',
    fontWeight: '400',
    textAlign: 'justify' as 'left' | 'center' | 'justify',
    letterSpacing: 0
  })
  
  // Debounced typography updates (clears previous timer)
  const typographySaveTimerRef = useRef<number | null>(null)
  const updateTypography = useCallback((key: keyof typeof typography, value: any) => {
    setTypography(prev => {
      const newTypography = { ...prev, [key]: value }
      // clear previous timer
      if (typographySaveTimerRef.current) {
        window.clearTimeout(typographySaveTimerRef.current)
      }
      // debounce save
      typographySaveTimerRef.current = window.setTimeout(() => {
        try {
          localStorage.setItem('readerTypography', JSON.stringify(newTypography))
        } catch (e) {
          // ignore storage errors
        }
        typographySaveTimerRef.current = null
      }, 250)
      return newTypography
    })
  }, [])
  
  const socketRef = useRef<Socket | null>(null)
  
  const setFontSize = useCallback((value: number) => updateTypography('fontSize', value), [updateTypography])
  const setLineHeight = useCallback((value: number) => updateTypography('lineHeight', value), [updateTypography])
  const setFontFamily = useCallback((value: string) => updateTypography('fontFamily', value), [updateTypography])
  const setFontWeight = useCallback((value: string) => updateTypography('fontWeight', value), [updateTypography])
  const setTextAlign = useCallback((value: string) => updateTypography('textAlign', value), [updateTypography])
  const setLetterSpacing = useCallback((value: number) => updateTypography('letterSpacing', value), [updateTypography])
  const [presence, setPresence] = useState<number>(0)
  const [participants, setParticipants] = useState<{ userId: string; username: string }[]>([])
  const [currentChapter, setCurrentChapter] = useState(0)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)
  const scrollPositionsRef = useRef<Record<number, number>>({})
  const currentChapterRef = useRef<number>(currentChapter)
  const router = useRouter()
  
  // Load chapters for books and suppress console errors
  useEffect(() => {
    suppressConsoleErrors()
    
    // Suppress layout warnings
    const originalWarn = console.warn
    console.warn = (...args) => {
      const message = args[0]?.toString() || ''
      if (message.includes('Layout was forced') || message.includes('flash of unstyled')) {
        return
      }
      originalWarn.apply(console, args)
    }
    
    if (content.contentType === 'BOOK' && content.chapters) {
      setChapters(content.chapters)
    }
    
    // Load saved typography settings
    const saved = localStorage.getItem('readerTypography')
    if (saved) {
      try {
        const savedTypography = JSON.parse(saved)
        setTypography(savedTypography)
      } catch (e) {
        // Ignore invalid saved data
      }
    }
    
    // Load saved theme
    const savedTheme = localStorage.getItem('readerTheme')
    if (savedTheme && ['light', 'dark', 'sepia'].includes(savedTheme)) {
      setTheme(savedTheme)
    }
  }, [content])

  // keep a ref of currentChapter to avoid stale closures when saving scroll
  useEffect(() => {
    currentChapterRef.current = currentChapter
  }, [currentChapter])

  // Scroll functions
  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // Force immediate update for chapter navigation
    setTimeout(() => updateProgress(0), 100)
  }, [updateProgress])

  const scrollToBottom = useCallback(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    setTimeout(() => updateProgress(100), 100)
  }, [updateProgress])

  // Navigate to chapter with proper scroll handling
  const navigateToChapter = useCallback((newChapter: number, direction: 'next' | 'prev') => {
    // Stop TTS when changing chapters
    speechSynthesis.cancel()
    setIsPlaying(false)
    
    // Save current scroll position (use ref to avoid stale value)
    scrollPositionsRef.current[currentChapterRef.current] = window.scrollY

    // Change chapter
    setCurrentChapter(newChapter)

    // Use scroll to top for next chapter, restore for previous
    if (direction === 'next') {
      // Use the scroll to top function for next chapter
      setTimeout(() => scrollToTop(), 50)
      updateProgress(0)
    } else {
      // For previous chapter, restore saved position after content loads
      const restorePosition = () => {
        const savedPosition = scrollPositionsRef.current[newChapter] ?? 0
        const maxScroll = Math.max(0, document.body.scrollHeight - window.innerHeight)
        const target = Math.min(savedPosition, maxScroll)
        window.scrollTo({ top: target, behavior: 'auto' })
        const scrollPercent = maxScroll > 0 ? (target / maxScroll) * 100 : 0
        updateProgress(Math.min(scrollPercent, 100))
      }
      setTimeout(restorePosition, 100)
    }
  }, [scrollToTop, updateProgress])

  // TTS functionality
  const toggleTTS = () => {
    const textContent = chapters.length > 0 
      ? chapters[currentChapter]?.body?.replace(/<[^>]*>/g, '') || ''
      : content.content.replace(/<[^>]*>/g, '')
    
    if (isPlaying) {
      speechSynthesis.pause()
      setIsPlaying(false)
    } else {
      if (speechSynthesis.paused) {
        speechSynthesis.resume()
      } else {
        const utterance = new SpeechSynthesisUtterance(textContent)
        utterance.rate = readingSpeed
        utterance.volume = isMuted ? 0 : 1
        utterance.onend = () => setIsPlaying(false)
        speechRef.current = utterance
        speechSynthesis.speak(utterance)
      }
      setIsPlaying(true)
    }
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
    if (speechRef.current) {
      speechRef.current.volume = isMuted ? 1 : 0
    }
  }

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

  const getThemeClasses = () => {
    switch (theme) {
      case 'dark':
        return 'bg-gray-900 text-gray-100'
      case 'sepia':
        return 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-900'
      default: // light
        return 'bg-gradient-to-br from-blue-50/30 to-indigo-50/30 text-slate-800'
    }
  }

  const getCardClasses = () => {
    switch (theme) {
      case 'dark':
        return 'bg-gray-800/50 border-gray-700'
      case 'sepia':
        return 'bg-amber-50/80 backdrop-blur-sm border-amber-200'
      default: // light
        return 'bg-white/70 backdrop-blur-sm border-slate-200/50'
    }
  }

  return (
    <div className={`min-h-screen transition-colors duration-200 ${getThemeClasses()}`}>
      <ProgressBar progress={progress} />
      
      {/* TTS Controls Bar */}
      <div className={`sticky top-16 z-40 backdrop-blur-sm border-b transition-colors duration-200 ${
        theme === 'dark' ? 'bg-gray-900/95 border-gray-700' :
        theme === 'sepia' ? 'bg-amber-50/95 border-amber-200' :
        'bg-white/95 border-slate-200'
      }`}>
        <div className="max-w-4xl mx-auto px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                onClick={() => router.back()}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-gray-800' :
                  theme === 'sepia' ? 'hover:bg-amber-100' :
                  'hover:bg-slate-100'
                }`}
                title="Close Reader"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <span className={`text-sm font-medium ${
                theme === 'dark' ? 'text-gray-300' :
                theme === 'sepia' ? 'text-amber-700' :
                'text-slate-600'
              }`}>Text-to-Speech</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={toggleTTS}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-gray-800' :
                  theme === 'sepia' ? 'hover:bg-amber-100' :
                  'hover:bg-slate-100'
                }`}
                title={isPlaying ? "Pause Reading" : "Start Reading"}
              >
                {isPlaying ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.586a1 1 0 01.707.293l2.414 2.414a1 1 0 00.707.293H15a2 2 0 012 2v0a2 2 0 01-2 2h-1.586a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 0010 14H9a2 2 0 01-2-2v0a2 2 0 012-2z" />
                  </svg>
                )}
              </button>
              
              <button
                onClick={toggleMute}
                className={`p-2 rounded-lg transition-colors ${
                  theme === 'dark' ? 'hover:bg-gray-800' :
                  theme === 'sepia' ? 'hover:bg-amber-100' :
                  'hover:bg-slate-100'
                }`}
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" clipRule="evenodd" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                )}
              </button>

              <select
                value={readingSpeed}
                onChange={(e) => setReadingSpeed(Number(e.target.value))}
                className={`text-sm border rounded px-2 py-1 transition-colors ${
                  theme === 'dark' ? 'bg-gray-800 border-gray-600 text-gray-300' :
                  theme === 'sepia' ? 'bg-amber-50 border-amber-300 text-amber-800' :
                  'bg-white border-slate-300 text-slate-700'
                }`}
                title="Reading Speed"
              >
                <option value={0.5}>0.5x</option>
                <option value={0.75}>0.75x</option>
                <option value={1}>1x</option>
                <option value={1.25}>1.25x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2x</option>
              </select>
            </div>
          </div>
        </div>
      </div>
      
      <div className="max-w-4xl mx-auto px-6 py-8">
        <header className={`mb-8 p-6 rounded-xl shadow-sm border ${getCardClasses()}`}>
          <h1 className="text-3xl font-bold mb-3 leading-tight">{content.title}</h1>
          <div className={`flex items-center gap-4 text-sm ${
            theme === 'dark' ? 'text-gray-300' : theme === 'sepia' ? 'text-amber-700' : 'text-slate-600'
          }`}>
            <span className="font-medium">By {content.author.username}</span>
            <span className="text-gray-400">•</span>
            <span>{chapters.length > 0 ? chapters[currentChapter]?.readingTime || 0 : content.estimatedTime} min read</span>
            <span className="text-gray-400">•</span>
            <span className={`capitalize px-2 py-1 rounded-full text-xs font-medium ${
              theme === 'dark' ? 'bg-blue-900/30 text-blue-300' :
              theme === 'sepia' ? 'bg-amber-100 text-amber-700' :
              'bg-blue-100 text-blue-700'
            }`}>
              {content.contentType}
            </span>
            {presence > 0 && (
              <span className={`ml-auto flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                theme === 'dark' ? 'bg-green-900/30 text-green-300' :
                theme === 'sepia' ? 'bg-green-100 text-green-700' :
                'bg-green-100 text-green-700'
              }`}>
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                {presence} online
              </span>
            )}
          </div>
          {participants.length > 0 && (
            <div className="mt-4 flex items-center gap-2">
              <span className={`text-xs ${
                theme === 'dark' ? 'text-gray-400' :
                theme === 'sepia' ? 'text-amber-600' :
                'text-slate-500'
              }`}>Reading with:</span>
              <div className="flex -space-x-2">
                {participants.slice(0, 5).map((p) => (
                  <div key={p.userId} className={`inline-flex items-center justify-center h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white text-xs font-medium border-2 shadow-sm ${
                    theme === 'dark' ? 'border-gray-800' :
                    theme === 'sepia' ? 'border-amber-50' :
                    'border-white'
                  }`} title={p.username}>
                    {p.username.slice(0, 2).toUpperCase()}
                  </div>
                ))}
                {participants.length > 5 && (
                  <div className={`inline-flex items-center justify-center h-8 w-8 rounded-full text-xs font-medium border-2 shadow-sm ${
                    theme === 'dark' ? 'bg-gray-600 text-gray-300 border-gray-800' :
                    theme === 'sepia' ? 'bg-amber-200 text-amber-700 border-amber-50' :
                    'bg-slate-200 text-slate-700 border-white'
                  }`} title={`${participants.length - 5} more`}>
                    +{participants.length - 5}
                  </div>
                )}
              </div>
            </div>
          )}
        </header>

        <ReaderSettings
          fontSize={typography.fontSize}
          setFontSize={setFontSize}
          lineHeight={typography.lineHeight}
          setLineHeight={setLineHeight}
          theme={theme}
          setTheme={setTheme}
          fontFamily={typography.fontFamily}
          setFontFamily={setFontFamily}
          fontWeight={typography.fontWeight}
          setFontWeight={setFontWeight}
          textAlign={typography.textAlign}
          setTextAlign={setTextAlign}
          letterSpacing={typography.letterSpacing}
          setLetterSpacing={setLetterSpacing}
        />

        {/* Chapter Navigation for Books */}
        {chapters.length > 0 && (
          <div className={`mb-8 p-6 rounded-xl shadow-sm border ${getCardClasses()}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-semibold text-lg">Chapter {currentChapter + 1} of {chapters.length}</h3>
                <h4 className={`text-xl font-bold mt-1 ${
                  theme === 'dark' ? 'text-gray-100' :
                  theme === 'sepia' ? 'text-amber-900' :
                  'text-slate-800'
                }`}>{chapters[currentChapter]?.title}</h4>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => navigateToChapter(Math.max(0, currentChapter - 1), 'prev')}
                  disabled={currentChapter === 0}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentChapter === 0
                      ? `cursor-not-allowed ${
                          theme === 'dark' ? 'bg-gray-700 text-gray-500' :
                          theme === 'sepia' ? 'bg-amber-200 text-amber-400' :
                          'bg-slate-200 text-slate-400'
                        }`
                      : `text-white shadow-sm hover:shadow-md transform hover:-translate-y-0.5 ${
                          theme === 'dark' ? 'bg-blue-600 hover:bg-blue-700' :
                          theme === 'sepia' ? 'bg-amber-600 hover:bg-amber-700' :
                          'bg-blue-600 hover:bg-blue-700'
                        }`
                  }`}
                >
                  ← Previous
                </button>
                <button
                  onClick={() => navigateToChapter(Math.min(chapters.length - 1, currentChapter + 1), 'next')}
                  disabled={currentChapter === chapters.length - 1}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentChapter === chapters.length - 1
                      ? `cursor-not-allowed ${
                          theme === 'dark' ? 'bg-gray-700 text-gray-500' :
                          theme === 'sepia' ? 'bg-amber-200 text-amber-400' :
                          'bg-slate-200 text-slate-400'
                        }`
                      : `text-white shadow-sm hover:shadow-md transform hover:-translate-y-0.5 ${
                          theme === 'dark' ? 'bg-blue-600 hover:bg-blue-700' :
                          theme === 'sepia' ? 'bg-amber-600 hover:bg-amber-700' :
                          'bg-blue-600 hover:bg-blue-700'
                        }`
                  }`}
                >
                  Next →
                </button>
              </div>
            </div>
            <div className={`w-full rounded-full h-2 ${
              theme === 'dark' ? 'bg-gray-700' :
              theme === 'sepia' ? 'bg-amber-200' :
              'bg-slate-200'
            }`}>
              <div 
                className="bg-gradient-to-r from-blue-500 to-purple-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${((currentChapter + 1) / chapters.length) * 100}%` }}
              ></div>
            </div>
          </div>
        )}

        <article
          className={`prose prose-lg max-w-none transition-all duration-200 p-8 rounded-xl shadow-sm border ${
            theme === 'dark'
              ? 'prose-invert prose-headings:text-gray-100 prose-p:text-gray-200 prose-strong:text-gray-100'
              : theme === 'sepia'
              ? 'prose-amber prose-headings:text-amber-900 prose-p:text-amber-800 prose-strong:text-amber-900'
              : 'prose-slate prose-headings:text-slate-800 prose-p:text-slate-700 prose-strong:text-slate-800'
          } ${getCardClasses()}`}
          style={{
            fontSize: `${typography.fontSize}px`,
            lineHeight: typography.lineHeight,
            fontFamily: typography.fontFamily,
            fontWeight: typography.fontWeight,
            textAlign: typography.textAlign,
            letterSpacing: `${typography.letterSpacing}px`
          }}
        >
          {chapters.length > 0 ? (
            <div dangerouslySetInnerHTML={{ __html: cleanImageTags(chapters[currentChapter]?.body) || 'Chapter content not available' }} />
          ) : (
            <div dangerouslySetInnerHTML={{ __html: cleanImageTags(content.content) }} />
          )}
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
                  ...payload,
                  contentId: content.id
                })
              }
            }}
          />
        )}

      </div>

      {/* Floating Scroll Buttons - Outside main container */}
      <div className="fixed bottom-6 right-6 z-[60] flex flex-col gap-2">
        <button
          onClick={scrollToTop}
          className={`p-3 rounded-full shadow-xl border-2 transition-all duration-200 hover:scale-110 ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-600 hover:bg-gray-700 text-white'
              : theme === 'sepia'
              ? 'bg-amber-100 border-amber-400 hover:bg-amber-200 text-amber-800'
              : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'
          }`}
          title="Scroll to Top"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </button>
        <button
          onClick={scrollToBottom}
          className={`p-3 rounded-full shadow-xl border-2 transition-all duration-200 hover:scale-110 ${
            theme === 'dark'
              ? 'bg-gray-800 border-gray-600 hover:bg-gray-700 text-white'
              : theme === 'sepia'
              ? 'bg-amber-100 border-amber-400 hover:bg-amber-200 text-amber-800'
              : 'bg-white border-gray-300 hover:bg-gray-50 text-gray-700'
          }`}
          title="Scroll to Bottom"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>
    </div>
  )
}