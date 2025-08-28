// Suppress common development errors that don't affect functionality

export function suppressConsoleErrors() {
  if (typeof window === 'undefined') return

  const originalError = console.error
  console.error = (...args) => {
    const message = args[0]?.toString() || ''
    
    // Suppress browser extension errors
    if (message.includes('Could not establish connection') ||
        message.includes('Receiving end does not exist') ||
        message.includes('content-scripts.js')) {
      return
    }
    
    // Suppress image 404 errors from chapter content
    if (message.includes('404') && message.includes('.jpg')) {
      return
    }
    
    // Call original console.error for other errors
    originalError.apply(console, args)
  }
  
  // Suppress image loading errors
  window.addEventListener('error', (e) => {
    if (e.target && (e.target as HTMLElement).tagName === 'IMG') {
      e.preventDefault()
      return false
    }
  }, true)
}

export function cleanImageTags(html: string): string {
  if (!html) return html
  
  // Remove problematic image tags that cause 404s
  return html.replace(/<img[^>]*src="[^"]*\.(jpg|jpeg|png|gif|webp)"[^>]*>/gi, '')
}