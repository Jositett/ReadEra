'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { BaseReaderLayout } from '../ReaderLayout/BaseReaderLayout'
import { useReaderState } from '../ReaderLayout/hooks/useReaderState'
import { useReadingProgress } from '@/hooks/useReadingProgress'
import { HighlightTool } from './HighlightTool'
import { Mail, ExternalLink, Calendar } from 'lucide-react'

interface NewsletterReaderProps {
  contentId: string
  title: string
  content: string
  author: { username: string; avatar?: string }
  estimatedTime: number
  publishedAt: string
  issueNumber?: number
  newsletterName?: string
  subscribeUrl?: string
}

export function NewsletterReaderNew({ 
  contentId, 
  title, 
  content, 
  author, 
  estimatedTime, 
  publishedAt,
  issueNumber,
  newsletterName,
  subscribeUrl
}: NewsletterReaderProps) {
  const { progress, updateProgress } = useReadingProgress(contentId)
  const { theme, setTheme, typography, updateTypography } = useReaderState()
  const isDark = theme === 'dark'
  
  const [selectedText, setSelectedText] = useState('')
  const [selectionPosition, setSelectionPosition] = useState({ x: 0, y: 0 })
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)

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

  // Header content with newsletter-specific controls
  const headerContent = subscribeUrl ? (
    <a
      href={subscribeUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2 px-3 py-1 reader-button-primary text-sm rounded-lg transition-colors"
    >
      <Mail className="w-3 h-3" />
      Subscribe
      <ExternalLink className="w-3 h-3" />
    </a>
  ) : null

  // TTS Controls
  const ttsControls = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <Mail className="w-5 h-5 text-current" />
        <div>
            <div className="font-medium text-sm">
            {newsletterName || 'Newsletter'}
            {issueNumber && ` #${issueNumber}`}
          </div>
          <div className={`${isDark ? 'text-gray-400' : 'text-gray-500'} text-xs`}>
            {new Date(publishedAt).toLocaleDateString()}
          </div>
        </div>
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
        {/* Newsletter Header */}
        <header className="mb-8">
          {/* Newsletter Branding */}
          <div className={`flex items-center gap-3 mb-4 p-4 rounded-lg border ${isDark ? 'bg-blue-900/20 border-blue-800' : 'bg-blue-50 border-blue-200'}`}>
            <Mail className="w-6 h-6 text-blue-600" />
            <div>
              <div className={`font-semibold`}> 
                {newsletterName || 'Newsletter'}
              </div>
                <div className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                {issueNumber ? `Issue #${issueNumber}` : 'Latest Issue'}
              </div>
            </div>
              <div className={`ml-auto flex items-center gap-2 text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
              <Calendar className="w-4 h-4" />
              {new Date(publishedAt).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>

          <div className={`flex items-center gap-4 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mb-6`}>
            <div className="flex items-center gap-2">
              {author.avatar && (
                <img 
                  src={author.avatar} 
                  alt={author.username}
                  className="w-6 h-6 rounded-full"
                />
              )}
              <span>By {author.username}</span>
            </div>
            <span>•</span>
            <span>{estimatedTime} min read</span>
            <span>•</span>
            <span>{Math.round(progress)}% complete</span>
          </div>
        </header>

        {/* Newsletter Content */}
        <article
          className={`prose prose-lg max-w-none newsletter-content mb-8 p-6 rounded-xl shadow-sm border ${isDark ? 'prose-invert bg-gray-800/50' : 'bg-white/70'}`}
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

        {/* Newsletter Footer */}
        <footer className={`mt-12 pt-8 border-t ${isDark ? 'border-gray-700' : 'border-gray-200'}`}>
          <div className={`rounded-lg p-6 ${isDark ? 'bg-gray-800' : 'bg-gray-50'}`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                {author.avatar && (
                  <img 
                    src={author.avatar} 
                    alt={author.username}
                    className="w-12 h-12 rounded-full"
                  />
                )}
                <div>
                  <div className="font-medium">{author.username}</div>
                  <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Newsletter Author
                  </div>
                </div>
              </div>

              {subscribeUrl && (
                <a
                  href={subscribeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  Subscribe to Newsletter
                  <ExternalLink className="w-4 h-4" />
                </a>
              )}
            </div>

            <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              <p>
                {newsletterName || 'This newsletter'} delivers curated content directly to your inbox.
                {issueNumber && ` This is issue #${issueNumber}.`}
              </p>
              <p className="mt-2">
                Published on {new Date(publishedAt).toLocaleDateString('en-US', { 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
          </div>
        </footer>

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