'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ProgressBar } from '../Reader/ProgressBar'
import { ReaderSettings } from './ReaderSettings'

interface BaseReaderLayoutProps {
  children: React.ReactNode
  title: string
  author: { username: string }
  progress: number
  chapterProgress?: number
  showChapterProgress?: boolean
  theme: string
  setTheme: (theme: string) => void
  typography: {
    fontSize: number
    lineHeight: number
    fontFamily: string
    fontWeight: string
    textAlign: string
    letterSpacing: number
    margin: number
  }
  onTypographyChange: (key: string, value: any) => void
  ttsControls?: React.ReactNode
  headerContent?: React.ReactNode
}

export function BaseReaderLayout({
  children,
  title,
  author,
  progress,
  chapterProgress,
  showChapterProgress,
  theme,
  setTheme,
  typography,
  onTypographyChange,
  ttsControls,
  headerContent
}: BaseReaderLayoutProps) {
  const router = useRouter()
  const [showControls, setShowControls] = useState(true)

  // Auto-hide controls after 3 seconds of inactivity
  useEffect(() => {
    let timer: NodeJS.Timeout
    
    const resetTimer = () => {
      setShowControls(true)
      clearTimeout(timer)
      timer = setTimeout(() => setShowControls(false), 3000)
    }

    const handleActivity = () => resetTimer()

    // Initial timer
    resetTimer()

    // Add event listeners for user activity
    window.addEventListener('mousemove', handleActivity)
    window.addEventListener('scroll', handleActivity)
    window.addEventListener('touchstart', handleActivity)
    window.addEventListener('keydown', handleActivity)

    return () => {
      clearTimeout(timer)
      window.removeEventListener('mousemove', handleActivity)
      window.removeEventListener('scroll', handleActivity)
      window.removeEventListener('touchstart', handleActivity)
      window.removeEventListener('keydown', handleActivity)
    }
  }, [])

  const getThemeClasses = useCallback(() => {
    switch (theme) {
      case 'dark':
        return 'bg-gray-900 text-gray-100'
      case 'sepia':
        return 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-950'
      default:
        return 'bg-gray-100 text-gray-900'
    }
  }, [theme])

  return (
    <div className={`min-h-screen transition-all duration-300 ease-in-out ${getThemeClasses()}`}>
      {/* Progress Bar */}
      <ProgressBar 
        progress={progress} 
        chapterProgress={chapterProgress} 
        showChapterProgress={showChapterProgress} 
      />

      {/* Unified Control Bar */}
      <div className={`fixed top-1 left-0 right-0 z-30 transition-all duration-300 ${
        showControls ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
      }`}>
        <div className={`mx-2 sm:mx-4 mt-2 rounded-xl backdrop-blur-md shadow-lg border transition-all duration-300 ${
          theme === 'dark' ? 'bg-gray-900/95 border-gray-700/50' :
          theme === 'sepia' ? 'bg-amber-50/95 border-amber-200/50' :
          'bg-gray-800/95 border-gray-600/50 text-white'
        }`}>
          <div className="px-2 sm:px-4 py-2 sm:py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  onClick={() => {
                    const urlParams = new URLSearchParams(window.location.search)
                    const from = urlParams.get('from')
                    const contentId = window.location.pathname.split('/').pop()
                    
                    if (from === 'details') {
                      router.push(`/content/${contentId}`)
                    } else if (from === 'admin') {
                      router.push('/admin/content')
                    } else {
                      router.push('/library')
                    }
                  }}
                  className={`p-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 flex-shrink-0 ${
                    theme === 'dark' ? 'hover:bg-gray-800/70' :
                    theme === 'sepia' ? 'hover:bg-amber-100/70' :
                    'hover:bg-gray-700/70'
                  }`}
                  title="Close Reader"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="font-medium text-sm sm:text-base truncate leading-tight">{title}</h1>
                  <p className={`text-xs hidden xs:block ${
                    theme === 'dark' ? 'text-gray-400' :
                    theme === 'sepia' ? 'text-amber-700' :
                    'text-gray-300'
                  }`}>
                    {author.username} • {Math.round(progress)}% complete
                  </p>
                  <p className={`text-xs xs:hidden ${
                    theme === 'dark' ? 'text-gray-400' :
                    theme === 'sepia' ? 'text-amber-700' :
                    'text-gray-300'
                  }`}>
                    {Math.round(progress)}%
                  </p>
                </div>
              </div>
              
              {/* All Controls */}
              <div className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
                {/* Page Navigation */}
                <button
                  onClick={() => {
                    const currentPos = window.scrollY
                    const viewportHeight = window.innerHeight
                    const targetPos = Math.max(0, currentPos - viewportHeight * 0.8)
                    window.scrollTo({ top: targetPos, behavior: 'smooth' })
                  }}
                  className={`p-1.5 sm:p-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${
                    theme === 'dark' ? 'hover:bg-gray-800/70' :
                    theme === 'sepia' ? 'hover:bg-amber-100/70' :
                    'hover:bg-gray-700/70'
                  }`}
                  title="Previous page"
                >
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <button
                  onClick={() => {
                    const currentPos = window.scrollY
                    const viewportHeight = window.innerHeight
                    const docHeight = document.body.scrollHeight
                    const targetPos = Math.min(docHeight - viewportHeight, currentPos + viewportHeight * 0.8)
                    window.scrollTo({ top: targetPos, behavior: 'smooth' })
                  }}
                  className={`p-1.5 sm:p-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 ${
                    theme === 'dark' ? 'hover:bg-gray-800/70' :
                    theme === 'sepia' ? 'hover:bg-amber-100/70' :
                    'hover:bg-gray-700/70'
                  }`}
                  title="Next page"
                >
                  <svg className="w-3 h-3 sm:w-4 sm:h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* TTS Controls */}
                {ttsControls && (
                  <>
                    <div className={`w-px h-3 sm:h-4 hidden xs:block ${
                      theme === 'dark' ? 'bg-gray-600' :
                      theme === 'sepia' ? 'bg-amber-300' :
                      'bg-gray-600'
                    }`} />
                    <div className="hidden sm:flex items-center gap-1 sm:gap-2">
                      {ttsControls}
                    </div>
                  </>
                )}

                {/* Header Content */}
                {headerContent && (
                  <>
                    <div className={`w-px h-3 sm:h-4 hidden xs:block ${
                      theme === 'dark' ? 'bg-gray-600' :
                      theme === 'sepia' ? 'bg-amber-300' :
                      'bg-gray-600'
                    }`} />
                    <div className="hidden sm:block">
                      {headerContent}
                    </div>
                  </>
                )}

                {/* Settings Button */}
                <div className={`w-px h-3 sm:h-4 ${
                  theme === 'dark' ? 'bg-gray-600' :
                  theme === 'sepia' ? 'bg-amber-300' :
                  'bg-gray-600'
                }`} />
                <ReaderSettings
                  fontSize={typography.fontSize}
                  setFontSize={(value) => onTypographyChange('fontSize', value)}
                  lineHeight={typography.lineHeight}
                  setLineHeight={(value) => onTypographyChange('lineHeight', value)}
                  theme={theme}
                  setTheme={setTheme}
                  fontFamily={typography.fontFamily}
                  setFontFamily={(value) => onTypographyChange('fontFamily', value)}
                  fontWeight={typography.fontWeight}
                  setFontWeight={(value) => onTypographyChange('fontWeight', value)}
                  textAlign={typography.textAlign}
                  setTextAlign={(value) => onTypographyChange('textAlign', value)}
                  letterSpacing={typography.letterSpacing}
                  setLetterSpacing={(value) => onTypographyChange('letterSpacing', value)}
                  margin={typography.margin}
                  setMargin={(value) => onTypographyChange('margin', value)}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="pt-12 sm:pt-16">
        {children}
      </div>
    </div>
  )
}