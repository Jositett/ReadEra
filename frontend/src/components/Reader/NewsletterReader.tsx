'use client'

import { useState, useEffect, useRef } from 'react'
import { Play, Pause, Volume2, VolumeX, Mail, ExternalLink, Calendar } from 'lucide-react'
import { ProgressBar } from './ProgressBar'
import { HighlightTool } from './HighlightTool'
import { ReaderSettings } from './ReaderSettings'
import { useReadingProgress } from '@/hooks/useReadingProgress'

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

export function NewsletterReader({ 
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
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [readingSpeed, setReadingSpeed] = useState(1)
  
  const { progress, updateProgress } = useReadingProgress(contentId)
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null)
  const contentRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleScroll = () => {
      const scrollPercent = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
      updateProgress(Math.min(scrollPercent, 100))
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
  }, [updateProgress])

  // Text-to-Speech functionality
  const toggleTTS = () => {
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

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
      <ProgressBar progress={progress} />
      
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-medium text-sm">
                  {newsletterName || 'Newsletter'}
                  {issueNumber && ` #${issueNumber}`}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {new Date(publishedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {/* TTS Controls */}
              <button
                onClick={toggleTTS}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                title={isPlaying ? "Pause Reading" : "Start Reading"}
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              
              <button
                onClick={toggleMute}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
                title={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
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

              {/* Subscribe Button */}
              {subscribeUrl && (
                <a
                  href={subscribeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
                >
                  <Mail className="w-3 h-3" />
                  Subscribe
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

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

        {/* Newsletter Header */}
        <header className="mb-8">
          {/* Newsletter Branding */}
          <div className="flex items-center gap-3 mb-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <Mail className="w-6 h-6 text-blue-600" />
            <div>
              <div className="font-semibold text-blue-900 dark:text-blue-100">
                {newsletterName || 'Newsletter'}
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300">
                {issueNumber ? `Issue #${issueNumber}` : 'Latest Issue'}
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
              <Calendar className="w-4 h-4" />
              {new Date(publishedAt).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>

          <h1 className="text-3xl font-bold mb-4 leading-tight">{title}</h1>
          
          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-6">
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
          ref={contentRef}
          className="prose prose-lg max-w-none dark:prose-invert newsletter-content"
          style={{
            fontSize: `${fontSize}px`,
            lineHeight: lineHeight,
            fontFamily: fontFamily,
            fontWeight: fontWeight,
            textAlign: textAlign as 'left' | 'center' | 'justify',
            letterSpacing: `${letterSpacing}px`
          }}
        >
          <div dangerouslySetInnerHTML={{ __html: content }} />
        </article>

        {/* Newsletter Footer */}
        <footer className="mt-12 pt-8 border-t border-gray-200 dark:border-gray-700">
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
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
                  <div className="text-sm text-gray-600 dark:text-gray-400">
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

            <div className="text-sm text-gray-600 dark:text-gray-400">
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

      <style jsx>{`
        .newsletter-content {
          /* Newsletter-specific styling */
        }
        .newsletter-content h2 {
          border-left: 4px solid #3b82f6;
          padding-left: 1rem;
          margin-left: -1rem;
        }
        .newsletter-content blockquote {
          border-left: 4px solid #e5e7eb;
          background: #f9fafb;
          padding: 1rem;
          margin: 1.5rem 0;
        }
        .dark .newsletter-content blockquote {
          background: #1f2937;
          border-left-color: #374151;
        }
      `}</style>
    </div>
  )
}