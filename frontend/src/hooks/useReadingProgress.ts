import { useState, useEffect, useCallback, useRef } from 'react'
import { apiClient } from '@/lib/api'

export function useReadingProgress(contentId: string) {
  const [progress, setProgress] = useState(0)
  const [chapterProgress, setChapterProgress] = useState(0)
  const [currentChapter, setCurrentChapter] = useState(0)
  const [timeSpent, setTimeSpent] = useState(0)
  const [startTime, setStartTime] = useState<number | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const lastSavedProgressRef = useRef(0)

  // Load initial progress
  useEffect(() => {
    const loadProgress = async () => {
      try {
        // Load from localStorage first
        const localKey = `reading-progress-${contentId}`
        const localData = localStorage.getItem(localKey)
        if (localData) {
          const parsed = JSON.parse(localData)
          setProgress(parsed.bookProgress || 0)
          setChapterProgress(parsed.chapterProgress || 0)
          setCurrentChapter(parsed.currentChapter || 0)
          lastSavedProgressRef.current = parsed.bookProgress || 0
        }
        
        // Load from API
        const data = await apiClient.getReadingProgress(contentId)
        if (data && data.progress > lastSavedProgressRef.current) {
          setProgress(data.progress)
          lastSavedProgressRef.current = data.progress
        }
        if (data) {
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

  const updateLocalProgress = useCallback((bookProgress: number, chapterProg: number, chapter: number) => {
    setProgress(bookProgress)
    setChapterProgress(chapterProg)
    setCurrentChapter(chapter)
    
    // Save to localStorage immediately
    const localKey = `reading-progress-${contentId}`
    const progressData = {
      bookProgress,
      chapterProgress: chapterProg,
      currentChapter: chapter,
      timestamp: Date.now()
    }
    localStorage.setItem(localKey, JSON.stringify(progressData))
  }, [contentId])

  const saveToAPI = useCallback(async (bookProgress: number) => {
    if (Math.abs(bookProgress - lastSavedProgressRef.current) < 1) return
    
    try {
      const currentTime = Date.now()
      const sessionTime = startTime ? Math.floor((currentTime - startTime) / 1000) : 0
      const totalTime = timeSpent + sessionTime
      
      await apiClient.updateReadingProgress(contentId, {
        progress: bookProgress,
        timeSpent: totalTime
      })
      
      lastSavedProgressRef.current = bookProgress
      setTimeSpent(totalTime)
      setStartTime(currentTime)
    } catch (error) {
      console.warn('Failed to save reading progress:', error)
    }
  }, [contentId, startTime, timeSpent])

  const updateProgress = useCallback((newProgress: number) => {
    setProgress(newProgress)
    updateLocalProgress(newProgress, chapterProgress, currentChapter)
  }, [updateLocalProgress, chapterProgress, currentChapter])

  return { 
    progress, 
    chapterProgress, 
    currentChapter,
    updateProgress, 
    updateLocalProgress,
    saveToAPI,
    timeSpent 
  }
}