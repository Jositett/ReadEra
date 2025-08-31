'use client'

import React, { useEffect, useState } from 'react'
import { useChapterLoader } from '@/hooks/useChapterLoader'
import { fixImageUrls } from '@/utils/imageUtils'

interface ChapterContentProps {
  chapterId?: string
  contentId: string
  content?: string
  theme: string
}

const getCardClasses = (theme: string) => {
  switch (theme) {
    case 'dark':
      return 'bg-gray-800/50 border-gray-700 backdrop-blur-md'
    case 'sepia':
      return 'bg-amber-50/80 backdrop-blur-sm border-amber-200'
    default:
      return 'bg-white/70 backdrop-blur-sm border-slate-200/50'
  }
}

export const ChapterContent: React.FC<ChapterContentProps> = ({ 
  chapterId, 
  contentId, 
  content: initialContent, 
  theme 
}) => {
  const isDark = theme === 'dark'
  const [content, setContent] = useState(initialContent || '')
  const { loadChapter, isChapterLoading } = useChapterLoader(contentId)
  const isLoading = chapterId ? isChapterLoading(chapterId) : false

  useEffect(() => {
    if (chapterId && !initialContent) {
      loadChapter(chapterId).then(chapter => {
        if (chapter) setContent(chapter.body)
      })
    }
  }, [chapterId, initialContent, loadChapter])

  if (isLoading) {
    return (
      <div className={`mb-8 p-6 rounded-xl shadow-sm border ${getCardClasses(theme)}`}>
        <div className="animate-pulse space-y-4">
          <div className={`${isDark ? 'bg-gray-600' : 'bg-gray-300'} h-4 rounded w-3/4`}></div>
          <div className={`${isDark ? 'bg-gray-600' : 'bg-gray-300'} h-4 rounded w-1/2`}></div>
          <div className={`${isDark ? 'bg-gray-600' : 'bg-gray-300'} h-4 rounded w-5/6`}></div>
        </div>
      </div>
    )
  }

  return (
    <div className={`mb-8 p-6 rounded-xl shadow-sm border transition-opacity duration-300 ${getCardClasses(theme)}`}>
      <div className={`prose max-w-none ${isDark ? 'prose-invert' : ''}`}>
        <div dangerouslySetInnerHTML={{ __html: fixImageUrls(content) }} />
      </div>
    </div>
  )
}