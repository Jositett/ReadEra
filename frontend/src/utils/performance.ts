/**
 * Performance utilities for React Reader components
 * Provides debouncing, throttling, and memoization helpers
 */

// Debounce function - delays execution until after delay has passed
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number,
  immediate?: boolean
): T => {
  let timeout: NodeJS.Timeout | null = null

  return ((...args: any[]) => {
    const later = () => {
      timeout = null
      if (!immediate) func(...args)
    }

    const callNow = immediate && !timeout

    if (timeout) clearTimeout(timeout)
    timeout = setTimeout(later, wait)

    if (callNow) func(...args)
  }) as T
}

// Throttle function - limits execution to once per delay period
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): T => {
  let inThrottle: boolean

  return ((...args: any[]) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }) as T
}

// Memoized scroll progress calculation - optimized for reader components
export const calculateScrollProgress = (): number => {
  const scrollTop = window.scrollY
  const docHeight = document.body.scrollHeight - window.innerHeight
  return docHeight > 0 ? Math.min((scrollTop / docHeight) * 100, 100) : 0
}

// Optimized chapter progress calculation
export const calculateChapterProgress = (
  currentChapter: number,
  scrollPercent: number,
  totalChapters: number
): number => {
  return Math.min(((currentChapter + scrollPercent / 100) / totalChapters) * 100, 100)
}

// Performance monitoring utility for development
export const createPerformanceMonitor = (componentName: string) => {
  if (process.env.NODE_ENV !== 'development') {
    return () => {}
  }

  let renderCount = 0
  const startTime = performance.now()

  return () => {
    renderCount++
    const currentTime = performance.now()
    const elapsedTime = currentTime - startTime

    console.log(`${componentName} - Render #${renderCount} (${elapsedTime.toFixed(2)}ms elapsed)`)
  }
}

// Optimized event listeners with automatic cleanup
export const addOptimizedEventListener = (
  element: Element | Window,
  eventName: string,
  handler: EventListener,
  options?: AddEventListenerOptions
) => {
  // Use passive listeners for better performance on scroll/touch events
  const optimizedOptions = {
    passive: ['scroll', 'touchstart', 'touchmove'].includes(eventName),
    ...options
  }

  element.addEventListener(eventName, handler, optimizedOptions)

  // Return cleanup function
  return () => {
    element.removeEventListener(eventName, handler, optimizedOptions)
  }
}

// Memory-efficient text truncation for previews
export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

// Optimized localStorage operations with error handling
export const safeLocalStorage = {
  get: <T>(key: string, fallback: T): T => {
    try {
      const item = localStorage.getItem(key)
      return item ? JSON.parse(item) : fallback
    } catch (e) {
      return fallback
    }
  },

  set: (key: string, value: any): void => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (e) {
      // Storage quota exceeded or other error
      console.warn('Failed to save to localStorage:', e)
    }
  },

  remove: (key: string): void => {
    try {
      localStorage.removeItem(key)
    } catch (e) {
      console.warn('Failed to remove from localStorage:', e)
    }
  }
}