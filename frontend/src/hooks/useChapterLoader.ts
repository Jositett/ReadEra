'use client'

import { useState, useCallback } from 'react'

interface Chapter {
  id: string
  title: string
  body: string
  order: number
  wordCount?: number
  readingTime?: number
}

export const useChapterLoader = (contentId: string) => {
  const [loadedChapters, setLoadedChapters] = useState<Record<string, Chapter>>({})
  const [loadingChapters, setLoadingChapters] = useState<Set<string>>(new Set())

  const loadChapter = useCallback(async (chapterId: string): Promise<Chapter | null> => {
    if (loadedChapters[chapterId]) {
      return loadedChapters[chapterId]
    }

    if (loadingChapters.has(chapterId)) {
      return null
    }

    setLoadingChapters(prev => new Set(prev).add(chapterId))

    try {
      const token = localStorage.getItem('accessToken')
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/content/${contentId}/chapters/${chapterId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })

      if (!response.ok) throw new Error('Failed to load chapter')

      const data = await response.json()
      const chapter = data.chapter

      setLoadedChapters(prev => ({ ...prev, [chapterId]: chapter }))
      return chapter
    } catch (error) {
      console.error('Error loading chapter:', error)
      return null
    } finally {
      setLoadingChapters(prev => {
        const newSet = new Set(prev)
        newSet.delete(chapterId)
        return newSet
      })
    }
  }, [contentId, loadedChapters, loadingChapters])

  const isChapterLoading = useCallback((chapterId: string) => {
    return loadingChapters.has(chapterId)
  }, [loadingChapters])

  return { loadChapter, isChapterLoading, loadedChapters }
}