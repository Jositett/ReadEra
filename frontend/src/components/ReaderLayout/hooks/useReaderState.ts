'use client'

import { useState, useEffect, useCallback, useRef } from 'react'

interface Typography {
  fontSize: number
  lineHeight: number
  fontFamily: string
  fontWeight: string
  textAlign: string
  letterSpacing: number
  margin: number
}

export function useReaderState() {
  const [theme, setTheme] = useState('light')
  const [typography, setTypography] = useState<Typography>({
    fontSize: 16,
    lineHeight: 1.6,
    fontFamily: 'Inter',
    fontWeight: '400',
    textAlign: 'justify',
    letterSpacing: 0,
    margin: 10
  })

  const typographySaveTimerRef = useRef<number | null>(null)

  // Load saved settings on mount
  useEffect(() => {
    // Load saved theme
    const savedTheme = localStorage.getItem('readerTheme')
    if (savedTheme && ['light', 'dark', 'sepia'].includes(savedTheme)) {
      setTheme(savedTheme)
    }

    // Load saved typography
    const savedTypography = localStorage.getItem('readerTypography')
    if (savedTypography) {
      try {
        const parsed = JSON.parse(savedTypography)
        setTypography(parsed)
      } catch (e) {
        // Ignore invalid saved data
      }
    }
  }, [])

  // Save theme when it changes
  useEffect(() => {
    localStorage.setItem('readerTheme', theme)
  }, [theme])

  // Debounced typography updates
  const updateTypography = useCallback((key: string, value: any) => {
    setTypography(prev => {
      const newTypography = { ...prev, [key as keyof Typography]: value }
      
      // Clear previous timer
      if (typographySaveTimerRef.current) {
        window.clearTimeout(typographySaveTimerRef.current)
      }
      
      // Debounce save
      typographySaveTimerRef.current = window.setTimeout(() => {
        try {
          localStorage.setItem('readerTypography', JSON.stringify(newTypography))
        } catch (e) {
          // Ignore storage errors
        }
        typographySaveTimerRef.current = null
      }, 250)
      
      return newTypography
    })
  }, [])

  return {
    theme,
    setTheme,
    typography,
    updateTypography
  }
}