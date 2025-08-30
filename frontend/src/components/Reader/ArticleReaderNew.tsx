'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { BaseReaderLayout } from '../ReaderLayout/BaseReaderLayout'
import { useReaderState } from '../ReaderLayout/hooks/useReaderState'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { HighlightTool } from './HighlightTool'
import { Share2, Bookmark, BookmarkCheck } from 'lucide-react'

interface ArticleReaderProps {
  contentId: string
  title: string
  content: string
  author: { username: string; avatar?: string }
  estimatedTime: number
  publishedAt: string
  tags?: string[]
}

export function ArticleReaderNew({ 
  contentId, 
  title, 
  content, 
  author, 
  estimatedTime, 
  publishedAt,
  tags = []
}: ArticleReaderProps) {
  const { progress, updateProgress } = useReadingProgress(contentId)
  const { theme, setTheme, typography, updateTypography } = useReaderState()
  const isDark = theme === 'dark'
  
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  const [isBookmarked, setIsBookmarked] = useState(false)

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
  }, [updateProgress])

  // TTS functionality
  const toggleTTS = useCallback(() => {
    if (isPlaying) {
      speechSynthesis.pause()
      setIsPlaying(false)
    } else {
      if (speechSynthesis.paused) {
        speechSynthesis.resume()
      } else {
        const utterance = new SpeechSynthesisUtterance(content.replace(/<[^>]*>/g, ''))
        utterance.rate = readingSpeed
        utterance.volume = isMuted ? 0 : 1
        utterance.onend = () => setIsPlaying(false)
        speechSynthesis.speak(utterance)
      }
      setIsPlaying(true)
    }
  }, [content, isPlaying, isMuted, readingSpeed])

  const shareArticle = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: title,
          text: `Check out this article by ${author.username}`,
          url: window.location.href,
        })
      } catch (error) {
        console.log('Error sharing:', error)
      }
    } else {
      navigator.clipboard.writeText(window.location.href)
    }
  }

  const toggleBookmark = () => {
    setIsBookmarked(!isBookmarked)
  }

  // Header content with article-specific controls
  const headerContent = (
    <div className="flex items-center gap-2">
      <button
        onClick={toggleBookmark}
        className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
        title={isBookmarked ? "Remove Bookmark" : "Bookmark Article"}
      >
        {isBookmarked ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
      </button>

      <button
        onClick={shareArticle}
        className={`p-2 rounded-lg transition-colors ${isDark ? 'hover:bg-gray-800' : 'hover:bg-gray-100'}`}
        title="Share Article"
      >
        <Share2 className="w-4 h-4" />
      </button>
    </div>
  )

  // TTS Controls
  const ttsControls = (
    <div className="flex items-center justify-between">
      <span className="text-sm font-medium">Text-to-Speech</span>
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
    <BaseReaderLayout
      title={title}
      author={author}
      progress={progress}
      theme={theme}
      setTheme={setTheme}
      typography={typography}
      onTypographyChange={updateTypography}
      ttsControls={ttsControls}
      headerContent={headerContent}
    >
      <div className="max-w-4xl mx-auto px-6 py-8 xl:pr-96">
        {/* Article Header */}
        <header className="mb-8">
          <div className={`flex items-center gap-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
            <span>{estimatedTime} min read</span>
            <span>•</span>
            <span>{Math.round(progress)}% complete</span>
            <span>•</span>
            <span>{new Date(publishedAt).toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}</span>
          </div>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {tags.map((tag, index) => (
                <span
                  key={index}
                  className={`px-3 py-1 rounded-full text-sm ${isDark ? 'bg-gray-800 text-gray-300' : 'bg-gray-100 text-gray-700'}`}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </header>

        {/* Article Content */}
        <article
          className={`prose prose-lg max-w-none mb-8 p-6 rounded-xl shadow-sm border backdrop-blur-sm ${isDark ? 'prose-invert bg-gray-800/50' : 'bg-white/70'}`}
          style={{
            fontSize: `${typography.fontSize}px`,
            lineHeight: typography.lineHeight,
            fontFamily: typography.fontFamily,
            fontWeight: typography.fontWeight,
            textAlign: typography.textAlign as 'left' | 'center' | 'justify',
            letterSpacing: `${typography.letterSpacing}px`
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: content }} />
        </article>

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
  )
}