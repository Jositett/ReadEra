'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { ChapterReader } from '@/components/Reader/ChapterReader'
import { ArticleReader } from '@/components/Reader/ArticleReader'
import { NewsletterReader } from '@/components/Reader/NewsletterReader'
import { UnifiedReader } from '@/components/Reader/UnifiedReader'
import { useAuth } from '@/lib/auth'

interface ContentData {
  id: string
  title: string
  description: string
  content: string
  contentType: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  author: {
    id: string
    username: string
    avatar?: string
  }
  estimatedTime: number
  viewCount: number
  createdAt: string
  coverImage: string
  metadata?: any
}

interface Chapter {
  id: string
  title: string
  body: string
  order: number
  slug: string
  wordCount?: number
  readingTime?: number
}

export default function ReadPage() {
  const params = useParams()
  const { user } = useAuth()
  const [content, setContent] = useState<ContentData | null>(null)
  const [chapters, setChapters] = useState<Chapter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    loadContent()
  }, [params.id, user])

  const loadContent = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const data = await apiClient.getContentForReading(params.id as string)
      setContent(data)

      // Check if chapters are already included in the response
      if (data.contentType === 'BOOK') {
        if (data.chapters && data.chapters.length > 0) {
          // Chapters already included in response
          setChapters(data.chapters.sort((a: Chapter, b: Chapter) => a.order - b.order))
        } else {
          // Fallback: load chapters separately
          try {
            const chaptersData = await apiClient.getChaptersByContent(params.id as string)
            setChapters(chaptersData.sort((a: Chapter, b: Chapter) => a.order - b.order))
          } catch (chapterError) {
            console.warn('Failed to load chapters, falling back to unified reader:', chapterError)
            setChapters([])
          }
        }
      }
    } catch (error) {
      console.error('Failed to load content:', error)
      setError('Failed to load content')
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please log in to read content</h1>
          <a
            href="/login"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Go to Login
          </a>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading content...</p>
        </div>
      </div>
    )
  }

  if (error || !content) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Content Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            {error || 'The requested content could not be found.'}
          </p>
          <button
            onClick={() => window.history.back()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  // Render appropriate reader based on content type
  switch (content.contentType) {
    case 'BOOK':
      if (chapters.length > 0) {
        return (
          <ChapterReader
            contentId={content.id}
            contentTitle={content.title}
            author={content.author}
            chapters={chapters}
          />
        )
      }
      // Fallback to unified reader if no chapters
      return (
        <UnifiedReader
          content={{
            id: content.id,
            title: content.title,
            content: content.content,
            author: content.author,
            estimatedTime: content.estimatedTime,
            contentType: content.contentType,
            chapters: chapters.length > 0 ? chapters : undefined
          }}
        />
      )

    case 'ARTICLE':
      return (
        <ArticleReader
          contentId={content.id}
          title={content.title}
          content={content.content}
          author={content.author}
          estimatedTime={content.estimatedTime}
          publishedAt={content.createdAt}
          tags={content.metadata?.tags || []}
        />
      )

    case 'NEWSLETTER':
      return (
        <NewsletterReader
          contentId={content.id}
          title={content.title}
          content={content.content}
          author={content.author}
          estimatedTime={content.estimatedTime}
          publishedAt={content.createdAt}
          issueNumber={content.metadata?.issueNumber}
          newsletterName={content.metadata?.newsletterName}
          subscribeUrl={content.metadata?.subscribeUrl}
        />
      )

    default:
      return (
        <UnifiedReader
          content={{
            id: content.id,
            title: content.title,
            content: content.content,
            author: content.author,
            estimatedTime: content.estimatedTime,
            contentType: content.contentType,
            chapters: content.contentType === 'BOOK' && chapters.length > 0 ? chapters : undefined
          }}
        />
      )
  }
}