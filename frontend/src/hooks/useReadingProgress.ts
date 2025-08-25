import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api'

export function useReadingProgress(contentId: string) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const fetchProgress = async () => {
      try {
        const response = await api.get(`/progress/${contentId}`)
        setProgress(response.data.progress || 0)
      } catch (error) {
        console.error('Failed to fetch progress:', error)
      }
    }

    fetchProgress()
  }, [contentId])

  const updateProgress = useCallback(async (newProgress: number) => {
    setProgress(newProgress)
    
    try {
      await api.put(`/progress/${contentId}`, {
        progress: newProgress,
        position: window.scrollY.toString()
      })
    } catch (error) {
      console.error('Failed to update progress:', error)
    }
  }, [contentId])

  return { progress, updateProgress }
}