'use client'

import { useState, useEffect } from 'react'
import { ProgressBar } from './ProgressBar'
import { HighlightTool } from './HighlightTool'
import { ReaderSettings } from './ReaderSettings'
import { useReadingProgress } from '@/hooks/useReadingProgress'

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
          </div>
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
          />
        )}
      </div>
    </div>
  )
}