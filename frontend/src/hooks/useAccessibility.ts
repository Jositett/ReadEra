'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

export interface UseFocusManagementOptions {
  initialFocusRef?: React.RefObject<HTMLElement>
  returnFocusRef?: React.RefObject<HTMLElement>
  trapFocus?: boolean
}

/**
 * Hook for managing focus within a modal or overlay
 * Implements proper focus traversal and escape handling
 */
export const useFocusManagement = (options: UseFocusManagementOptions = {}) => {
  const { initialFocusRef, returnFocusRef, trapFocus = true } = options
  const containerRef = useRef<HTMLDivElement>(null)

  // cspell:ignore contenteditable activedescendant
  const focusableElementsString = 'a[href], area[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), iframe, object, embed, [tabindex="0"], [contenteditable], [aria-activedescendant]'

  const getFocusableElements = useCallback(() => {
    if (!containerRef.current) return []
    return Array.from(containerRef.current.querySelectorAll(focusableElementsString)).filter(
      el => el instanceof HTMLElement && window.getComputedStyle(el).display !== 'none'
    ) as HTMLElement[]
  }, [])

  const handleTabKey = useCallback((e: KeyboardEvent) => {
    if (!trapFocus) return

    const focusableElements = getFocusableElements()
    if (focusableElements.length === 0) return

    const firstElement = focusableElements[0]
    const lastElement = focusableElements[focusableElements.length - 1]

    if (e.key === 'Tab') {
      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          lastElement.focus()
          e.preventDefault()
        }
      } else {
        if (document.activeElement === lastElement) {
          firstElement.focus()
          e.preventDefault()
        }
      }
    }
  }, [trapFocus, getFocusableElements])

  const handleEscapeKey = useCallback(() => {
    if (returnFocusRef?.current) {
      returnFocusRef.current.focus()
    }
  }, [returnFocusRef])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        handleTabKey(e)
      } else if (e.key === 'Escape') {
        handleEscapeKey()
      }
    }

    if (containerRef.current && trapFocus) {
      document.addEventListener('keydown', handleKeyDown)
      return () => document.removeEventListener('keydown', handleKeyDown)
    }
  }, [trapFocus, handleTabKey, handleEscapeKey])

  // Set initial focus when component mounts
  useEffect(() => {
    if (initialFocusRef?.current) {
      // Small delay to ensure DOM is ready
      const timer = setTimeout(() => {
        initialFocusRef.current?.focus()
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [initialFocusRef])

  return {
    containerRef
  }
}

/**
 * Hook for managing keyboard shortcuts
 */
export const useKeyboardShortcuts = (
  shortcuts: Record<string, () => void>,
  options: { preventDefault?: boolean } = {}
) => {
  const { preventDefault = true } = options

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const isCtrl = e.ctrlKey || e.metaKey
      const isAlt = e.altKey
      const isShift = e.shiftKey

      // Create a compound key string
      const keyString = [
        isCtrl && 'ctrl',
        isAlt && 'alt',
        isShift && 'shift',
        key
      ].filter(Boolean).join('+')

      const action = shortcuts[keyString] || shortcuts[key]
      if (action) {
        if (preventDefault) {
          e.preventDefault()
          e.stopPropagation()
        }
        action()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [shortcuts, preventDefault])
}

/**
 * Hook for screen reader announcements
 */
export const useAnnouncer = () => {
  const [announcer, setAnnouncer] = useState<HTMLDivElement | null>(null)

  const announce = useCallback((message: string, priority: 'polite' | 'assertive' = 'polite') => {
    let element = announcer
    
    if (!element) {
      element = document.createElement('div')
      element.setAttribute('aria-live', priority)
      element.setAttribute('aria-atomic', 'true')
      element.className = 'sr-only'
      element.id = 'accessibility-announcer'
      document.body.appendChild(element)
      setAnnouncer(element)
    }

    element.textContent = message

    // Clear the message after a brief delay
    setTimeout(() => {
      if (element) {
        element.textContent = ''
      }
    }, 1000)
  }, [announcer])

  return { announce }
}

/**
 * Hook for managing element visibility state for screen readers
 */
export const useScreenReaderVisibility = () => {
  const hideFromScreenReader = useCallback((element: HTMLElement | null) => {
    if (element) {
      element.setAttribute('aria-hidden', 'true')
    }
  }, [])

  const showToScreenReader = useCallback((element: HTMLElement | null) => {
    if (element) {
      element.removeAttribute('aria-hidden')
    }
  }, [])

  const setH1FromPageTitle = useCallback(() => {
    const title = document.title
    let h1 = document.querySelector('h1')

    if (h1) {
      h1.textContent = title
      h1.setAttribute('aria-label', title)
    } else {
      h1 = document.createElement('h1')
      h1.textContent = title
      h1.setAttribute('aria-label', title)
      h1.className = 'sr-only'
      document.body.insertBefore(h1, document.body.firstChild)
    }
  }, [])

  return {
    hideFromScreenReader,
    showToScreenReader,
    setH1FromPageTitle
  }
}

/**
 * Hook helper for ARIA labels
 */
export const generateAriaLabel = (
  baseLabel: string,
  context?: Record<string, any>
): string => {
  if (!context) return baseLabel

  const contextString = Object.entries(context)
    .filter(([_, value]) => value !== null && value !== undefined && value !== '')
    .map(([key, value]) => `${key}: ${value}`)
    .join(', ')

  return contextString ? `${baseLabel}. ${contextString}` : baseLabel
}