'use client'

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { BaseReaderLayout } from '../ReaderLayout/BaseReaderLayout'
import { useReaderState } from '../ReaderLayout/hooks/useReaderState'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { HighlightTool } from './HighlightTool'
import { io, Socket } from 'socket.io-client'
import { fixImageUrls } from '@/utils/imageUtils'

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

export const UnifiedReaderNew: React.FC<UnifiedReaderProps> = ({ content }) => {
  const { 
    progress, 
    chapterProgress: hookChapterProgress, 
    currentChapter: hookCurrentChapter,
    updateLocalProgress,
    saveToAPI
  } = useReadingProgress(content.id)
  const { theme, setTheme, typography, updateTypography } = useReaderState()
  
  // Chapter and TTS state
  const [currentChapter, setCurrentChapter] = useState(0)
  const [chapterProgress, setChapterProgress] = useState(0)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  
  // Highlighting state
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  
  // Real-time collaboration
  const [participants, setParticipants] = useState<any[]>([])
  const [presence, setPresence] = useState(0)
  
  const socketRef = useRef<Socket | null>(null)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)

  // Load chapters for books
  useEffect(() => {
    if (content.contentType === 'BOOK' && content.chapters) {
      setChapters(content.chapters)
    }
  }, [content])

  // Scroll progress tracking
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.body.scrollHeight - window.innerHeight
      const scrollPercent = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0
      
      // Update chapter progress for current chapter
      setChapterProgress(scrollPercent)
      
      // Calculate overall book progress if we have chapters
      if (chapters.length > 0) {
        const chapterWeight = 100 / chapters.length
        const bookProgress = (currentChapter * chapterWeight) + (scrollPercent * chapterWeight / 100)
        updateLocalProgress(Math.min(bookProgress, 100), scrollPercent, currentChapter)
      } else {
        updateLocalProgress(scrollPercent, scrollPercent, 0)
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

    window.addEventListener('scroll', handleScroll, { passive: true })
    document.addEventListener('mouseup', handleSelection, { passive: true })

    return () => {
      window.removeEventListener('scroll', handleScroll)
      document.removeEventListener('mouseup', handleSelection)
    }
  }, [updateLocalProgress])

  // Save to API on unmount
  useEffect(() => {
    return () => {
      if (chapters.length > 0) {
        const chapterWeight = 100 / chapters.length
        const finalProgress = (currentChapter * chapterWeight) + (chapterProgress * chapterWeight / 100)
        saveToAPI(finalProgress)
      } else {
        saveToAPI(progress)
      }
    }
  }, [chapters.length, currentChapter, chapterProgress, progress, saveToAPI])

  // TTS functionality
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

  // Chapter navigation
  const flipWrapperRef = useRef<HTMLDivElement | null>(null)

  const navigateToChapter = useCallback((newChapter: number) => {
    // Navigate using a page-flip animation instead of immediately scrolling
    speechSynthesis.cancel()
    setIsPlaying(false)

    // Save current progress to API before changing chapter
    if (chapters.length > 0) {
      const chapterWeight = 100 / chapters.length
      const currentBookProgress = (currentChapter * chapterWeight) + (chapterProgress * chapterWeight / 100)
      saveToAPI(currentBookProgress)
    }

    const wrapper = flipWrapperRef.current
    const performSwap = () => {
      setCurrentChapter(newChapter)
      setChapterProgress(0)

      // Update book progress based on new chapter
      if (chapters.length > 0) {
        const chapterWeight = 100 / chapters.length
        const bookProgress = newChapter * chapterWeight
        updateLocalProgress(bookProgress, 0, newChapter)
      }
    }

    if (wrapper) {
      // Choose reverse flip when going to a previous chapter
      const isReverse = newChapter < currentChapter
      const addClass = isReverse ? 'reader-page-flip-reverse' : 'reader-page-flip'
      const removeClass = isReverse ? 'reader-page-flip-reverse' : 'reader-page-flip'

      // Add flip class to animate out, then swap at halfway
      wrapper.classList.remove('reader-page-flip', 'reader-page-flip-reverse')
      // Force reflow to restart animation
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      void wrapper.offsetWidth
      wrapper.classList.add(addClass)

      // Swap content at half the animation duration (approx 300ms)
      const mid = 300
      const end = 600
      const midTimer = window.setTimeout(() => {
        performSwap()
      }, mid)

      // Remove the animation class after the animation ends
      const endTimer = window.setTimeout(() => {
        wrapper.classList.remove(removeClass)
      }, end + 20)

      // Cleanup timers if needed later (not stored in ref since short-lived)
    } else {
      // Fallback: immediate swap
      performSwap()
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [chapters.length, currentChapter, chapterProgress, saveToAPI, updateLocalProgress])

  // Memoized reading content
  const readingContent = useMemo(() => ({
    text: chapters.length > 0 ? chapters[currentChapter]?.body || '' : content.content,
    time: chapters.length > 0 ? chapters[currentChapter]?.readingTime || 0 : content.estimatedTime
  }), [chapters, currentChapter, content.content, content.estimatedTime])

  // TTS Controls component
  const ttsControls = (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium">Text-to-Speech</span>
      <div className="flex items-center gap-2">
        <button
          onClick={toggleTTS}
          className="reader-button p-2 rounded-lg transition-colors"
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
          className="reader-button p-2 rounded-lg transition-colors"
          title={isMuted ? "Unmute" : "Mute"}
        >
          {isMuted ? (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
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
          className="reader-input text-sm border rounded px-2 py-1"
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
  )

  return (
    <BaseReaderLayout
      title={content.title}
      author={content.author}
      progress={progress}
      chapterProgress={chapterProgress}
      showChapterProgress={chapters.length > 0}
      theme={theme}
      setTheme={setTheme}
      typography={typography}
      onTypographyChange={updateTypography}
      ttsControls={ttsControls}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 xl:pr-96">
        {/* Chapter Navigation for Books */}
        {chapters.length > 0 && (
          <div className="reader-content-bg mb-6 sm:mb-8 p-4 sm:p-6 rounded-xl shadow-sm border backdrop-blur-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <div className="min-w-0">
                <h3 className="font-semibold text-base sm:text-lg">Chapter {currentChapter + 1} of {chapters.length}</h3>
                <h4 className="text-lg sm:text-xl font-bold mt-1 line-clamp-2">{chapters[currentChapter]?.title}</h4>
              </div>
              <div className="flex gap-2 sm:gap-3 flex-shrink-0">
                <button
                  onClick={() => navigateToChapter(Math.max(0, currentChapter - 1))}
                  disabled={currentChapter === 0}
                  className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentChapter === 0 ? 'reader-button opacity-50 cursor-not-allowed' : 'reader-button-primary'
                  }`}
                >
                  Previous
                </button>
                <button
                  onClick={() => navigateToChapter(Math.min(chapters.length - 1, currentChapter + 1))}
                  disabled={currentChapter === chapters.length - 1}
                  className={`px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
                    currentChapter === chapters.length - 1 ? 'reader-button opacity-50 cursor-not-allowed' : 'reader-button-primary'
                  }`}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="reader-flip-wrapper">
          <article
            ref={flipWrapperRef}
            className="reader-content-bg prose max-w-none break-words mb-6 sm:mb-8 p-4 sm:p-6 rounded-xl shadow-sm border backdrop-blur-sm"
            style={{
              fontSize: `${typography.fontSize}px`,
              lineHeight: typography.lineHeight,
              fontFamily: typography.fontFamily,
              fontWeight: typography.fontWeight,
              textAlign: typography.textAlign as 'left' | 'center' | 'justify',
              letterSpacing: `${typography.letterSpacing}px`,
              margin: `${typography.margin}px`
            }}
          >
            <div dangerouslySetInnerHTML={{ __html: fixImageUrls(readingContent.text) }} />
          </article>
        </div>

        {/* Highlight Tool */}
        {selectedText && (
          <HighlightTool
            text={selectedText}
            position={selectionPosition}
            contentId={content.id}
            onHighlight={() => setSelectedText('')}
            onBroadcastHighlight={() => {}}
          />
        )}
      </div>
    </BaseReaderLayout>
  )
}