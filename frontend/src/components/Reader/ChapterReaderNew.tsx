'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { BaseReaderLayout } from '../ReaderLayout/BaseReaderLayout'
import { useReaderState } from '../ReaderLayout/hooks/useReaderState'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { HighlightTool } from './HighlightTool'
import { ChevronLeft, ChevronRight, List } from 'lucide-react'

interface Chapter {
  id: string
  title: string
  body: string
  order: number
  slug: string
  wordCount?: number
  readingTime?: number
}

interface ChapterReaderProps {
  contentId: string
  contentTitle: string
  author: { username: string }
  chapters: Chapter[]
  initialChapter?: number
}

export function ChapterReaderNew({ 
  contentId, 
  contentTitle, 
  author, 
  chapters, 
  initialChapter = 0 
}: ChapterReaderProps) {
  const { progress, updateProgress } = useReadingProgress(contentId)
  const { theme, setTheme, typography, updateTypography } = useReaderState()
  const isDark = theme === 'dark'
  
  const [currentChapterIndex, setCurrentChapterIndex] = useState(initialChapter)
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [showTOC, setShowTOC] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)

  const currentChapter = chapters[currentChapterIndex]
  const totalChapters = chapters.length
  const overallProgress = ((currentChapterIndex + (progress / 100)) / totalChapters) * 100

  // Scroll progress tracking
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY
      const docHeight = document.body.scrollHeight - window.innerHeight
      const scrollPercent = docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0
      updateProgress(scrollPercent)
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
  }, [updateProgress, currentChapterIndex])

  // TTS functionality
  const toggleTTS = useCallback(() => {
    if (isPlaying) {
      speechSynthesis.pause()
      setIsPlaying(false)
    } else {
      if (speechSynthesis.paused) {
        speechSynthesis.resume()
      } else {
        const utterance = new SpeechSynthesisUtterance(currentChapter.body.replace(/<[^>]*>/g, ''))
        utterance.rate = readingSpeed
        utterance.volume = isMuted ? 0 : 1
        utterance.onend = () => setIsPlaying(false)
        speechSynthesis.speak(utterance)
      }
      setIsPlaying(true)
    }
  }, [currentChapter.body, isPlaying, isMuted, readingSpeed])

  const flipWrapperRef = useRef<HTMLDivElement | null>(null)

  const goToChapter = (index: number) => {
    if (index >= 0 && index < totalChapters) {
      speechSynthesis.cancel()
      setIsPlaying(false)
      setShowTOC(false)
      updateProgress(0)

      const wrapper = flipWrapperRef.current
      const performSwap = () => {
        setCurrentChapterIndex(index)
        window.scrollTo({ top: 0, behavior: 'auto' })
      }

      if (wrapper) {
        const isReverse = index < currentChapterIndex
        const addClass = isReverse ? 'reader-page-flip-reverse' : 'reader-page-flip'
        const removeClass = addClass

        wrapper.classList.remove('reader-page-flip', 'reader-page-flip-reverse')
        // force reflow
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        void wrapper.offsetWidth
        wrapper.classList.add(addClass)

        const mid = 300
        const end = 600
        window.setTimeout(() => performSwap(), mid)
        window.setTimeout(() => wrapper.classList.remove(removeClass), end + 20)
      } else {
        performSwap()
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }

  // Header content with TOC button
  const headerContent = (
    <button
      onClick={() => setShowTOC(!showTOC)}
      className={`p-2 rounded-lg transition-colors reader-button`}
      title="Table of Contents"
    >
      <List className="w-5 h-5 text-current" />
    </button>
  )

  // TTS Controls
  const ttsControls = (
    <div className="flex items-center justify-between">
      <div>
        <h1 className="font-semibold text-lg truncate max-w-xs">{contentTitle}</h1>
        <p className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
          Chapter {currentChapterIndex + 1} of {totalChapters}
        </p>
      </div>
      <div className="flex items-center gap-2">
          <button
          onClick={toggleTTS}
          className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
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

        <select
          value={readingSpeed}
          onChange={(e) => setReadingSpeed(Number(e.target.value))}
          className="text-sm border rounded px-2 py-1 bg-transparent"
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
    <>
      <BaseReaderLayout
        title={currentChapter.title}
        author={author}
        progress={overallProgress}
        theme={theme}
        setTheme={setTheme}
        typography={typography}
        onTypographyChange={updateTypography}
        ttsControls={ttsControls}
        headerContent={headerContent}
      >
        <div className="max-w-4xl mx-auto px-6 py-8 xl:px-96">
          {/* Chapter Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold mb-2">{currentChapter.title}</h2>
            <div className={`flex items-center gap-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              <span>By {author.username}</span>
              <span>•</span>
              <span>Chapter {currentChapterIndex + 1} of {totalChapters}</span>
              {currentChapter.readingTime && (
                <>
                  <span>•</span>
                  <span>{currentChapter.readingTime} min read</span>
                </>
              )}
            </div>
          </div>

          {/* Chapter Content */}
          <div className="reader-flip-wrapper">
            <article
              ref={flipWrapperRef}
              className={`prose max-w-none mb-8 p-6 rounded-xl shadow-sm border ${isDark ? 'prose-invert reader-content-bg' : 'reader-content-bg'} backdrop-blur-sm`}
              style={{
                fontSize: `${typography.fontSize}px`,
                lineHeight: typography.lineHeight,
                fontFamily: typography.fontFamily,
                fontWeight: typography.fontWeight,
                textAlign: typography.textAlign as 'left' | 'center' | 'justify',
                letterSpacing: `${typography.letterSpacing}px`
              }}
            >
              <div dangerouslySetInnerHTML={{ __html: currentChapter.body }} />
            </article>
          </div>

          {/* Chapter Navigation */}
            <div className={`flex items-center justify-between mt-12 pt-8 border-t`}> 
            <button
              onClick={() => goToChapter(currentChapterIndex - 1)}
              disabled={currentChapterIndex === 0}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed reader-button`}
            >
              <ChevronLeft className="w-4 h-4 text-current" />
              Previous Chapter
            </button>

            <div className="text-center">
              <div className={`${isDark ? 'text-gray-400' : 'text-gray-600'} text-sm`}>
                {currentChapterIndex + 1} / {totalChapters}
              </div>
              <div className={`${isDark ? 'text-gray-400' : 'text-gray-500'} text-xs mt-1`}>
                {Math.round(overallProgress)}% Complete
              </div>
            </div>

            <button
              onClick={() => goToChapter(currentChapterIndex + 1)}
              disabled={currentChapterIndex === totalChapters - 1}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed reader-button`}
            >
              Next Chapter
              <ChevronRight className="w-4 h-4 text-current" />
            </button>
          </div>

          {/* Highlight Tool */}
          {selectedText && (
            <HighlightTool
              text={selectedText}
              contentId={contentId}
              position={selectionPosition}
              onHighlight={() => setSelectedText('')}
              onBroadcastHighlight={() => {}}
            />
          )}
        </div>
      </BaseReaderLayout>

      {/* Table of Contents Sidebar - Desktop */}
    <div className="hidden xl:block fixed left-4 top-4 bottom-4 w-80 z-40">
  <div className={`reader-theme-container reader-theme-${theme} h-full rounded-xl border backdrop-blur-md shadow-xl transition-all duration-300 reader-control-text ${
          isDark
            ? 'bg-gray-900/90 border-gray-700/50'
            : theme === 'sepia'
            ? 'bg-amber-50/90 border-amber-200/50'
            : 'bg-white/90 border-gray-200/50'
        }`}>
              <div className={`p-6 border-b`}> 
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-current" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              <h2 className="font-semibold">Contents</h2>
            </div>
          </div>
          <div className="overflow-y-auto flex-1 p-2">
            {chapters.map((chapter, index) => (
              <button
                key={chapter.id}
                onClick={() => goToChapter(index)}
                className={`w-full text-left p-3 rounded-lg mb-1 transition-all duration-200 hover:scale-[1.02] ${
                  index === currentChapterIndex 
                    ? `reader-button-primary shadow-sm` 
                    : `hover:opacity-90`
                }`}
              >
                <div className="font-medium text-sm">{chapter.title}</div>
                <div className={`text-xs mt-1`}>
                  Chapter {index + 1}
                  {chapter.readingTime && ` • ${chapter.readingTime} min`}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table of Contents Sidebar - Mobile */}
      {showTOC && (
        <>
          <div className={`xl:hidden fixed inset-y-0 left-0 z-50 w-80 reader-theme-container reader-theme-${theme} ${isDark ? 'bg-gray-900/90 border-r border-gray-700/50 shadow-lg' : 'bg-white/90 border-r border-gray-200/50 shadow-lg'}`}>
        <div className={`p-4 border-b reader-control-text ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className="flex items-center justify-between">
                <h2 className="font-semibold">Table of Contents</h2>
                <button
                  onClick={() => setShowTOC(false)}
                  className={`p-1 rounded ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
                >
                  ×
                </button>
              </div>
            </div>
            <div className="overflow-y-auto h-full pb-20">
              {chapters.map((chapter, index) => (
                <button
                  key={chapter.id}
                  onClick={() => goToChapter(index)}
                  className={`w-full text-left p-4 border-b transition-colors ${isDark ? 'border-gray-800' : 'border-gray-100'} ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-50'} ${index === currentChapterIndex ? (isDark ? 'bg-blue-900/20 border-l-4 border-l-blue-500' : 'bg-blue-50 border-l-4 border-l-blue-500') : ''}`}
                >
                  <div className="font-medium text-sm">{chapter.title}</div>
                  <div className={`text-xs mt-1 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Chapter {index + 1}
                    {chapter.readingTime && ` • ${chapter.readingTime} min read`}
                  </div>
                </button>
              ))}
            </div>
          </div>
          <div
            className="xl:hidden fixed inset-0 bg-black/8 z-40"
            onClick={() => setShowTOC(false)}
          />
        </>
      )}
    </>
  )
}