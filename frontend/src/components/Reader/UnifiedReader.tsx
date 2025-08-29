'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { ProgressBar } from './ProgressBar'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { io, Socket } from 'socket.io-client'
import {
  useKeyboardShortcuts,
  useAnnouncer,
  useScreenReaderVisibility,
  generateAriaLabel
} from '@/hooks/useAccessibility'
import { suppressConsoleErrors, cleanImageTags } from '@/lib/errorSuppression'

// Utility functions for performance optimization
const debounce = (func: (...args: any[]) => any, wait: number) => {
  let timeout: NodeJS.Timeout | null = null
  return (...args: any[]) => {
    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}

const throttle = (func: (...args: any[]) => any, limit: number) => {
  let inThrottle: boolean
  return (...args: any[]) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

// Lazy load heavy components
const HighlightTool = React.lazy(() => import('./HighlightTool').then(module => ({ default: module.HighlightTool })))
const ReaderSettings = React.lazy(() => import('./ReaderSettings').then(module => ({ default: module.ReaderSettings })))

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

const calculateScrollProgress = (): number => {
  const scrollTop = window.scrollY
  const docHeight = document.body.scrollHeight - window.innerHeight
  return docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0
}

export const UnifiedReader: React.FC<UnifiedReaderProps> = ({ content }) => {
  const router = useRouter()
  const { progress, updateProgress } = useReadingProgress(content.id)
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [theme, setTheme] = useState('light')
  const [typography, setTypography] = useState({
    fontSize: 16,
    lineHeight: 1.6,
    fontFamily: 'Inter',
    fontWeight: '400',
    textAlign: 'justify' as 'left' | 'center' | 'justify',
    letterSpacing: 0,
    margin: 10
  })

  // Refs for performance optimization
  const socketRef = useRef<Socket | null>(null)
  const scrollPositionsRef = useRef<Record<number, number>>({})
  const currentChapterRef = useRef<number>(0)
  const typographySaveTimerRef = useRef<number | null>(null)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)

  // State for swipe gestures and TTS
  const [currentChapter, setCurrentChapter] = useState(0)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [chapterProgress, setChapterProgress] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  const [touchStartX, setTouchStartX] = useState<number | null>(null)
  const [touchStartY, setTouchStartY] = useState<number | null>(null)
  const [isSwipeActive, setIsSwipeActive] = useState(false)
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | null>(null)
  const [participants, setParticipants] = useState<any[]>([])
  const [presence, setPresence] = useState(0)
  
  // Accessibility hooks
  const { announce } = useAnnouncer()
  const { setH1FromPageTitle } = useScreenReaderVisibility()

  // Initialize accessibility features
  useEffect(() => {
    setH1FromPageTitle()
  }, [setH1FromPageTitle, content.title])

  // Keyboard shortcuts
  useKeyboardShortcuts({
    't': () => {
      const themes = ['light', 'dark', 'sepia']
      const currentIndex = themes.indexOf(theme)
      const nextTheme = themes[(currentIndex + 1) % themes.length]
      setTheme(nextTheme)
      announce(`Theme changed to ${nextTheme}`, 'polite')
    },
    's': () => {
      announce('Settings panel opened', 'polite')
    },
    'h': () => {
      announce('Highlight mode toggled', 'polite')
    },
    'ArrowLeft': () => {
      if (chapters.length > 1 && currentChapter > 0) {
        navigateToChapter(currentChapter - 1, 'prev')
        announce(`Navigated to previous chapter: ${chapters[currentChapter - 1]?.title}`, 'polite')
      }
    },
    'ArrowRight': () => {
      if (chapters.length > 1 && currentChapter < chapters.length - 1) {
        navigateToChapter(currentChapter + 1, 'next')
        announce(`Navigated to next chapter: ${chapters[currentChapter + 1]?.title}`, 'polite')
      }
    }
  })
  
  
  
  
  
  
  
  
  
  

  // Keep a ref of currentChapter to avoid stale closures when saving scroll
  useEffect(() => {
    currentChapterRef.current = currentChapter
  }, [currentChapter])

  // Save theme to localStorage when it changes
  useEffect(() => {
    localStorage.setItem('readerTheme', theme)
  }, [theme])

  // Debounced typography updates with improved performance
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

  // Memoized setter functions for typography
  const setFontSize = useCallback((value: number) => updateTypography('fontSize', value), [updateTypography])
  const setLineHeight = useCallback((value: number) => updateTypography('lineHeight', value), [updateTypography])
  const setFontFamily = useCallback((value: string) => updateTypography('fontFamily', value), [updateTypography])
  const setFontWeight = useCallback((value: string) => updateTypography('fontWeight', value), [updateTypography])
  const setTextAlign = useCallback((value: string) => updateTypography('textAlign', value), [updateTypography])
  const setLetterSpacing = useCallback((value: number) => updateTypography('letterSpacing', value), [updateTypography])
  const setMargin = useCallback((value: number) => updateTypography('margin', value), [updateTypography])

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

  // Scroll functions with proper caching to avoid recreations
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
      scrollToTop()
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

  // Swipe gesture handlers with proper state management
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0]
    setTouchStartX(touch.clientX)
    setTouchStartY(touch.clientY)
    setSwipeDirection(null)
    // Only activate swipe mode if we have chapters to navigate
    setIsSwipeActive(chapters.length > 1)
  }, [chapters.length])

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isSwipeActive || !touchStartX) return

    const touch = e.touches[0]
    const deltaX = touch.clientX - touchStartX
    const deltaY = Math.abs(touch.clientY - (touchStartY || 0))

    // Prevent vertical scrolling interference by requiring horizontal dominance
    if (deltaY > Math.abs(deltaX)) {
      setIsSwipeActive(false)
      return
    }

    // Determine swipe direction
    if (Math.abs(deltaX) > 50) { // Minimum swipe distance
      setSwipeDirection(deltaX < 0 ? 'left' : 'right')
    }
  }, [isSwipeActive, touchStartX, touchStartY, chapters.length])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!isSwipeActive || !touchStartX) return

    const touch = e.changedTouches[0]
    const deltaX = touch.clientX - touchStartX
    const deltaY = Math.abs(touch.clientY - (touchStartY || 0))

    // Reset swipe state
    setIsSwipeActive(false)
    setSwipeDirection(null)
    setTouchStartX(null)
    setTouchStartY(null)

    // Only trigger navigation if horizontal movement dominates and meets minimum distance
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > deltaY && chapters.length > 1) {
      if (deltaX < 0) { // Swipe left - next chapter
        const nextChapter = Math.min(chapters.length - 1, currentChapter + 1)
        if (nextChapter !== currentChapter) {
          navigateToChapter(nextChapter, 'next')
        }
      } else { // Swipe right - previous chapter
        const prevChapter = Math.max(0, currentChapter - 1)
        if (prevChapter !== currentChapter) {
          navigateToChapter(prevChapter, 'prev')
        }
      }
    }
  }, [isSwipeActive, touchStartX, touchStartY, currentChapter, chapters.length, navigateToChapter])

  // TTS functionality with proper cleanup
  const toggleTTS = useCallback(() => {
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
  }, [chapters, currentChapter, content.content, isPlaying, isMuted, readingSpeed])

  const toggleMute = useCallback(() => {
    setIsMuted(prev => {
      const newMuted = !prev
      if (speechRef.current) {
        speechRef.current.volume = newMuted ? 0 : 1
      }
      return newMuted
    })
  }, [])

  // WebSocket functionality for real-time collaboration with debounced connection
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

  // Optimized scroll handling with throttling and debounced progress updates
  useEffect(() => {
    // Throttled scroll handler for better performance
    const throttledScrollHandler = throttle(() => {
      const scrollPercent = calculateScrollProgress()
      updateProgress(Math.min(scrollPercent, 100))

      // Calculate chapter progress for books
      if (chapters.length > 0) {
        const chapterProgressPercent = ((currentChapter + scrollPercent / 100) / chapters.length) * 100
        setChapterProgress(Math.min(chapterProgressPercent, 100))
      }

      // Emit progress update via WebSocket (throttled)
      if (socketRef.current) {
        socketRef.current.emit('progress-update', {
          progress: scrollPercent,
          position: window.scrollY.toString()
        })
      }
    }, 16) // ~60fps throttling

    const handleSelection = debounce(() => {
      const selection = window.getSelection()
      if (selection && selection.toString().trim()) {
        const range = selection.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        setSelectedText(selection.toString())
        setSelectionPosition({ x: rect.left, y: rect.top })
      } else {
        setSelectedText('')
      }
    }, 100) // Debounce text selection to prevent excessive re-renders

    window.addEventListener('scroll', throttledScrollHandler, { passive: true })
    document.addEventListener('mouseup', handleSelection, { passive: true })

    return () => {
      window.removeEventListener('scroll', throttledScrollHandler)
      document.removeEventListener('mouseup', handleSelection)
    }
  }, [updateProgress, content.id, chapters.length, currentChapter])

  // Memoized computed values for theme classes
  const getThemeClasses = useCallback(() => {
    switch (theme) {
      case 'dark':
        return 'bg-gray-900 text-gray-100'
      case 'sepia':
        return 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-950'
      default: // light
        return 'bg-gradient-to-br from-slate-50 to-gray-50 text-slate-900'
    }
  }, [theme])

  const getCardClasses = useCallback(() => {
    switch (theme) {
      case 'dark':
        return 'bg-gray-800/50 border-gray-700 backdrop-blur-md'
      case 'sepia':
        return 'bg-amber-50/80 backdrop-blur-sm border-amber-200'
      default: // light
        return 'bg-white/70 backdrop-blur-sm border-slate-200/50'
    }
  }, [theme])

  // Memoized reading content to avoid recalculations
  const readingContent = useMemo(() => ({
    text: chapters.length > 0 ? chapters[currentChapter]?.body || '' : content.content,
    time: chapters.length > 0 ? chapters[currentChapter]?.readingTime || 0 : content.estimatedTime
  }), [chapters, currentChapter, content.content, content.estimatedTime])

  return (
    <div className={`min-h-screen transition-all duration-300 ease-in-out ${getThemeClasses()}`}>
      <ProgressBar progress={progress} />

      {/* Chapter Progress Indicator */}
      {chapters.length > 0 && chapterProgress > 0 && (
        <div className="fixed top-4 left-4 z-50">
          <div className={`bg-white/90 dark:bg-gray-800/90 rounded-lg px-3 py-2 shadow-lg backdrop-blur-sm border ${getCardClasses()}`}>
            <div className="flex items-center gap-2">
              <div className="text-xs font-medium text-slate-600 dark:text-gray-300">
                Chapter Progress
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                {Math.round(chapterProgress)}%
              </div>
            </div>
            <div className="w-24 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-blue-600 dark:bg-blue-400 rounded-full transition-all duration-300"
                style={{ width: `${chapterProgress}%` }}
              ></div>
            </div>
          </div>
        </div>
      )}

      {/* TTS Controls Bar */}
      <div className={`sticky top-16 z-40 backdrop-blur-sm border-b transition-all duration-300 ${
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

      <div
        className="max-w-4xl mx-auto px-6 py-8"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{ touchAction: isSwipeActive ? 'none' : 'auto' }}
      >
        <header className={`mb-8 p-6 rounded-xl shadow-sm border ${getCardClasses()}`}>
          <h1 className="text-3xl font-bold mb-3 leading-tight">{content.title}</h1>
          <div className={`flex items-center gap-4 text-sm ${
            theme === 'dark' ? 'text-gray-300' : theme === 'sepia' ? 'text-amber-700' : 'text-slate-600'
          }`}>
            <span className="font-medium">By {content.author.username}</span>
            <span className="text-gray-400">•</span>
            <span>{readingContent.time} min read</span>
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

        <React.Suspense fallback={<div>Loading settings...</div>}>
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
            margin={typography.margin}
            setMargin={setMargin}
          />
        </React.Suspense>

        {/* Chapter Navigation for Books */}
        {chapters.length > 0 && (
          <div className={`mb-8 p-6 rounded-xl shadow-sm border transition-opacity duration-300 ${getCardClasses()}`}>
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
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-800'
                  }`}
                >
                  Previous
                </button>
                <button
                  onClick={() => navigateToChapter(Math.min(chapters.length - 1, currentChapter + 1), 'next')}
                  disabled={currentChapter === chapters.length - 1}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentChapter === chapters.length - 1
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-800'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
            <div className="prose dark:prose-invert max-w-none">
              <div dangerouslySetInnerHTML={{ __html: readingContent.text }} />
            </div>
          </div>
        )}

        <article
          className={`prose dark:prose-invert max-w-none break-words mb-8 p-6 rounded-xl shadow-sm border ${getCardClasses()}`}
          style={{
            fontSize: `${typography.fontSize}px`,
            lineHeight: typography.lineHeight,
            fontFamily: typography.fontFamily,
            fontWeight: typography.fontWeight,
            textAlign: typography.textAlign,
            letterSpacing: `${typography.letterSpacing}px`,
            margin: `${typography.margin}px`
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: readingContent.text }} />
        </article>

        {selectedText && (
          <React.Suspense fallback={<div>Loading highlight tool...</div>}>
            <HighlightTool
              text={selectedText}
              position={selectionPosition}
              contentId={content.id}
              onHighlight={() => setSelectedText('')}
              onBroadcastHighlight={(payload) => {
                if (socketRef.current) {
                  socketRef.current.emit('new-highlight', {
                    ...payload
                  })
                }
              }}
            />
          </React.Suspense>
        )}

        {/* Mobile-Optimized Floating Scroll Buttons */}
        <div className="fixed bottom-6 right-4 z-50 flex flex-col gap-3
                        sm:bottom-8 sm:right-6
                        md:bottom-12 md:right-8
                        lg:right-12">
        {/* Swipe Gesture Visual Feedback */}
        {isSwipeActive && swipeDirection && (
          <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-50 pointer-events-none">
            <div className={`
              flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-sm border transition-all duration-300
              ${swipeDirection === 'left'
                ? 'bg-blue-50/80 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                : 'bg-green-50/80 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
              } ${theme === 'sepia'
                ? swipeDirection === 'left'
                  ? 'bg-amber-50/80 border-amber-200 text-amber-700'
                  : 'bg-orange-50/80 border-orange-200 text-orange-700'
                : ''
              }
            `}>
              <svg
                className={`${swipeDirection === 'left' ? 'rotate-180' : ''} w-4 h-4`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
              </svg>
              <span className="text-sm font-medium">
                {swipeDirection === 'left' ? 'Next Chapter' : 'Previous Chapter'}
              </span>
            </div>
          </div>
        )}
           {/* Scroll to Top Button - Enhanced for Mobile */}
           <button
             onClick={scrollToTop}
             className="group relative
                        w-14 h-14 sm:w-16 sm:h-16 md:w-[3.5rem] md:h-[3.5rem]
                        bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm
                        border border-slate-200/70 dark:border-gray-700/70
                        rounded-full shadow-lg hover:shadow-xl
                        transition-all duration-300 hover:scale-110 active:scale-95
                        focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:ring-offset-2
                        focus:ring-offset-white dark:focus:ring-offset-gray-900
                        touch-manipulation"
             aria-label="Scroll to top"
             title="Scroll to top"
             style={{
               WebkitTapHighlightColor: 'transparent',
               touchAction: 'manipulation'
             }}
           >
             <div className="w-full h-full flex items-center justify-center min-w-[44px] min-h-[44px]">
               <svg
                 className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8
                            text-slate-600 dark:text-gray-300
                            group-hover:text-blue-600 dark:group-hover:text-blue-400
                            transition-colors"
                 fill="none"
                 stroke="currentColor"
                 viewBox="0 0 24 24"
                 aria-hidden="true"
               >
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
               </svg>
             </div>
           </button>

           {/* Scroll to Bottom Button - Enhanced for Mobile */}
           <button
             onClick={scrollToBottom}
             className="group relative
                        w-14 h-14 sm:w-16 sm:h-16 md:w-[3.5rem] md:h-[3.5rem]
                        bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm
                        border border-slate-200/70 dark:border-gray-700/70
                        rounded-full shadow-lg hover:shadow-xl
                        transition-all duration-300 hover:scale-110 active:scale-95
                        focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:ring-offset-2
                        focus:ring-offset-white dark:focus:ring-offset-gray-900
                        touch-manipulation"
             aria-label="Scroll to bottom"
             title="Scroll to bottom"
             style={{
               WebkitTapHighlightColor: 'transparent',
               touchAction: 'manipulation'
             }}
           >
             <div className="w-full h-full flex items-center justify-center min-w-[44px] min-h-[44px]">
               <svg
                 className="w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8
                            text-slate-600 dark:text-gray-300
                            group-hover:text-blue-600 dark:group-hover:text-blue-400
                            transition-colors"
                 fill="none"
                 stroke="currentColor"
                 viewBox="0 0 24 24"
                 aria-hidden="true"
               >
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
               </svg>
             </div>
           </button>
         </div>
       </div>
     </div>
  )
}