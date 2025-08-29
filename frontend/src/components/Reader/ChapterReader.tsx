'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, BookOpen, List, Play, Pause, Volume2, VolumeX } from 'lucide-react'
import { ProgressBar } from './ProgressBar'
import { HighlightTool } from './HighlightTool'
import { ReaderSettings } from './ReaderSettings'
import { useReadingProgress } from '@/hooks/useReadingProgress'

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

export function ChapterReader({ 
  contentId, 
  contentTitle, 
  author, 
  chapters, 
  initialChapter = 0 
}: ChapterReaderProps) {
  const [currentChapterIndex, setCurrentChapterIndex] = useState(initialChapter)
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [fontSize, setFontSize] = useState(16)
  const [lineHeight, setLineHeight] = useState(1.6)
  const [theme, setTheme] = useState('light')
  const [fontFamily, setFontFamily] = useState('Inter')
  const [fontWeight, setFontWeight] = useState('400')
  const [textAlign, setTextAlign] = useState('left')
  const [letterSpacing, setLetterSpacing] = useState(0)
  const [margin, setMargin] = useState(10)
  const [showTOC, setShowTOC] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  
  const { progress, updateProgress } = useReadingProgress(contentId)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  const currentChapter = chapters[currentChapterIndex]
  const totalChapters = chapters.length

  // Calculate overall progress across all chapters
  const overallProgress = ((currentChapterIndex + (progress / 100)) / totalChapters) * 100

  useEffect(() => {
    const handleScroll = () => {
      if (contentRef.current) {
        const element = contentRef.current
        const scrollPercent = (element.scrollTop / (element.scrollHeight - element.clientHeight)) * 100
        updateProgress(Math.min(scrollPercent, 100))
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

    const contentElement = contentRef.current
    if (contentElement) {
      contentElement.addEventListener('scroll', handleScroll)
    }
    document.addEventListener('mouseup', handleSelection)
    
    return () => {
      if (contentElement) {
        contentElement.removeEventListener('scroll', handleScroll)
      }
      document.removeEventListener('mouseup', handleSelection)
    }
  }, [updateProgress, currentChapterIndex])

  // Text-to-Speech functionality
  const toggleTTS = () => {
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
        speechRef.current = utterance
        speechSynthesis.speak(utterance)
      }
      setIsPlaying(true)
    }
  }

  const stopTTS = () => {
    speechSynthesis.cancel()
    setIsPlaying(false)
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
    if (speechRef.current) {
      speechRef.current.volume = isMuted ? 1 : 0
    }
  }

  const goToChapter = (index: number) => {
    if (index >= 0 && index < totalChapters) {
      stopTTS()
      setCurrentChapterIndex(index)
      setShowTOC(false)
      updateProgress(0)
      if (contentRef.current) {
        contentRef.current.scrollTop = 0
      }
    }
  }

  const nextChapter = () => goToChapter(currentChapterIndex + 1)
  const prevChapter = () => goToChapter(currentChapterIndex - 1)

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      <ProgressBar progress={overallProgress} />
      
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowTOC(!showTOC)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                title="Table of Contents"
              >
                <List className="w-5 h-5" />
              </button>
              <div>
                <h1 className="font-semibold text-lg truncate max-w-xs">{contentTitle}</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Chapter {currentChapterIndex + 1} of {totalChapters}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* TTS Controls */}
              <button
                onClick={toggleTTS}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                title={isPlaying ? "Pause Reading" : "Start Reading"}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              </button>
              
              <button
                onClick={toggleMute}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>

              {/* Reading Speed */}
              <select
                value={readingSpeed}
                onChange={(e) => setReadingSpeed(Number(e.target.value))}
                className="text-sm bg-transparent border border-gray-300 dark:border-gray-600 rounded px-2 py-1"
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

      {/* Table of Contents Sidebar */}
      {showTOC && (
        <div className="fixed inset-y-0 left-0 z-50 w-80 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-700 shadow-lg">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Table of Contents</h2>
              <button
                onClick={() => setShowTOC(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded"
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
                className={`w-full text-left p-4 hover:bg-gray-50 dark:hover:bg-gray-800 border-b border-gray-100 dark:border-gray-800 transition-colors ${
                  index === currentChapterIndex ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-l-blue-500' : ''
                }`}
              >
                <div className="font-medium text-sm">{chapter.title}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Chapter {index + 1}
                  {chapter.readingTime && ` • ${chapter.readingTime} min read`}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ReaderSettings
          fontSize={fontSize}
          setFontSize={setFontSize}
          lineHeight={lineHeight}
          setLineHeight={setLineHeight}
          theme={theme}
          setTheme={setTheme}
          fontFamily={fontFamily}
          setFontFamily={setFontFamily}
          fontWeight={fontWeight}
          setFontWeight={setFontWeight}
          textAlign={textAlign}
          setTextAlign={setTextAlign}
          letterSpacing={letterSpacing}
          setLetterSpacing={setLetterSpacing}
          margin={margin}
          setMargin={setMargin}
        />

        {/* Chapter Header */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-2">{currentChapter.title}</h2>
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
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
        <div
          ref={contentRef}
          className="prose max-w-none dark:prose-invert"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight,
            fontFamily: fontFamily,
            fontWeight: fontWeight,
            textAlign: textAlign as 'left' | 'center' | 'justify',
            letterSpacing: `${letterSpacing}px`
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: currentChapter.body }} />
        </div>

        {/* Chapter Navigation */}
        <div className="flex items-center justify-between mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={prevChapter}
            disabled={currentChapterIndex === 0}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Chapter
          </button>

          <div className="text-center">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {currentChapterIndex + 1} / {totalChapters}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-500 mt-1">
              {Math.round(overallProgress)}% Complete
            </div>
          </div>

          <button
            onClick={nextChapter}
            disabled={currentChapterIndex === totalChapters - 1}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next Chapter
            <ChevronRight className="w-4 h-4" />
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

      {/* Overlay for TOC */}
      {showTOC && (
        <div
          className="fixed inset-0 bg-black/20 z-40"
          onClick={() => setShowTOC(false)}
        />
      )}
    </div>
  )
}