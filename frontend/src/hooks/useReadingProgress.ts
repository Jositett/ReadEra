import { useState, useEffect, useCallback, useRef } from 'react'
import { apiClient } from '@/lib/api'

export function useReadingProgress(contentId: string) {
  const [progress, setProgress] = useState(0)
  const [timeSpent, setTimeSpent] = useState(0)
  const [startTime, setStartTime] = useState<number | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  // Load initial progress
  useEffect(() => {
    const loadProgress = async () => {
      try {
        const data = await apiClient.getReadingProgress(contentId)
        if (data) {
          setProgress(data.progress || 0)
          setTimeSpent(data.timeSpent || 0)
        }
      } catch (error) {
        console.warn('Failed to load reading progress:', error)
      }
    }

    if (contentId) {
      loadProgress()
      setStartTime(Date.now())
    }
  }, [contentId])

  const updateProgress = useCallback(async (newProgress: number) => {
    setProgress(newProgress)
    
    // Calculate time spent
    const currentTime = Date.now()
    const sessionTime = startTime ? Math.floor((currentTime - startTime) / 1000) : 0
    const totalTime = timeSpent + sessionTime
    
    // Debounce API calls to prevent race conditions
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    
    timeoutRef.current = setTimeout(async () => {
      try {
        await apiClient.updateReadingProgress(contentId, {
          progress: newProgress,
          timeSpent: totalTime
        })
        setTimeSpent(totalTime)
        setStartTime(currentTime)
      } catch (error) {
        console.warn('Failed to update reading progress:', error)
      }
    }, 1000) // Debounce for 1 second
  }, [contentId, startTime, timeSpent])

  return { progress, updateProgress, timeSpent }
}