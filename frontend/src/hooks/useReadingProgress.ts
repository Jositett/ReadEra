import { useState, useEffect, useCallback } from 'react'
import { apiClient } from '@/lib/api'

export function useReadingProgress(contentId: string) {
  const [progress, setProgress] = useState(0)

  const updateProgress = useCallback(async (newProgress: number) => {
    setProgress(newProgress)
    // TODO: Implement progress API routes
    // Temporarily disabled to prevent 404 errors
  }, [contentId])

  return { progress, updateProgress }
}