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
  showTTSControls?: boolean
  ttsControls?: React.ReactNode
  headerContent?: React.ReactNode
}

export function BaseReaderLayout({
  children,
  title,
  author,
  progress,
  theme,
  setTheme,
  typography,
  onTypographyChange,
  showTTSControls = false,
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
        return 'bg-white text-gray-900'
    }
  }, [theme])

  return (
    <div className={`min-h-screen transition-all duration-300 ease-in-out ${getThemeClasses()}`}>
      {/* Progress Bar */}
      <ProgressBar progress={progress} />

      {/* Auto-hiding Top Bar */}
      <div className={`fixed top-0 left-0 right-0 z-30 transition-transform duration-300 ${
        showControls ? 'translate-y-0' : '-translate-y-full'
      }`}>
        <div className={`backdrop-blur-sm border-b transition-all duration-300 ${
          theme === 'dark' ? 'bg-gray-900/95 border-gray-700' :
          theme === 'sepia' ? 'bg-amber-50/95 border-amber-200' :
          'bg-white/95 border-gray-200'
        }`}>
          <div className="w-full px-6 py-3">
            <div className="flex items-center justify-between max-w-none">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  onClick={() => router.back()}
                  className={`p-2 rounded-lg transition-colors flex-shrink-0 ${
                    theme === 'dark' ? 'hover:bg-gray-800' :
                    theme === 'sepia' ? 'hover:bg-amber-100' :
                    'hover:bg-gray-100'
                  }`}
                  title="Close Reader"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
                <div className="min-w-0 flex-1">
                  <h1 className="font-semibold text-lg truncate">{title}</h1>
                  <p className={`text-sm ${
                    theme === 'dark' ? 'text-gray-300' :
                    theme === 'sepia' ? 'text-amber-700' :
                    'text-gray-600'
                  }`}>
                    By {author.username}
                  </p>
                </div>
              </div>
              
              {/* Header Content (TTS controls, etc.) */}
              {headerContent && (
                <div className="flex items-center gap-2 flex-shrink-0">
                  {headerContent}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TTS Controls Bar (if enabled) */}
      {showTTSControls && ttsControls && (
        <div className={`fixed top-16 left-0 right-0 z-20 transition-transform duration-300 ${
          showControls ? 'translate-y-0' : '-translate-y-full'
        }`}>
          <div className={`backdrop-blur-sm border-b transition-all duration-300 ${
            theme === 'dark' ? 'bg-gray-900/95 border-gray-700' :
            theme === 'sepia' ? 'bg-amber-50/95 border-amber-200' :
            'bg-white/95 border-slate-200'
          }`}>
            <div className="w-full px-6 py-3">
              {ttsControls}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className={`${showTTSControls ? 'pt-32' : 'pt-20'}`}>
        {children}
      </div>

      {/* Reader Settings */}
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
  )
}