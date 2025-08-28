'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { BookOpen, Clock, Eye, User, Calendar, Tag, Mail, ExternalLink } from 'lucide-react'
import { useAuth } from '@/lib/auth'

interface ContentDetail {
  id: string
  title: string
  description: string
  contentType: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  author: {
    id: string
    username: string
    avatar?: string
  }
  estimatedTime: number
  viewCount: number
  createdAt: string
  coverImage?: string
  metadata?: any
  // Book-specific
  chapters?: Array<{
    id: string
    title: string
    order: number
  }>
  chapterCount?: number
  totalWords?: number
  // Article-specific
  tags?: string[]
  category?: string
  readingLevel?: string
  // Newsletter-specific
  issueNumber?: number
  newsletterName?: string
  subscribeUrl?: string
  previousIssues?: any[]
}

export default function ContentDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [content, setContent] = useState<ContentDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    loadContentDetail()
  }, [params.id, user])

  const loadContentDetail = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const data = await apiClient.getContentDetail(params.id as string)
      setContent(data)
    } catch (error) {
      console.error('Failed to load content detail:', error)
      setError('Failed to load content details')
    } finally {
      setLoading(false)
    }
  }

  const startReading = () => {
    router.push(`/read/${content?.id}`)
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please log in to view content</h1>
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
          <p className="text-gray-600 dark:text-gray-400">Loading content details...</p>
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
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-start gap-6">
            {/* Cover Image */}
            {content.coverImage && (
              <div className="flex-shrink-0">
                <img
                  src={content.coverImage}
                  alt={content.title}
                  className="w-32 h-48 object-cover rounded-lg shadow-md"
                />
              </div>
            )}

            {/* Content Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                  content.contentType === 'BOOK' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                  content.contentType === 'ARTICLE' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                  'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                }`}>
                  {content.contentType}
                </span>
              </div>

              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                {content.title}
              </h1>

              {content.description && (
                <p className="text-gray-600 dark:text-gray-400 mb-4 leading-relaxed">
                  {content.description}
                </p>
              )}

              {/* Author */}
              <div className="flex items-center gap-3 mb-4">
                {content.author.avatar && (
                  <img
                    src={content.author.avatar}
                    alt={content.author.username}
                    className="w-10 h-10 rounded-full"
                  />
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-500" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {content.author.username}
                    </span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 text-sm text-gray-600 dark:text-gray-400 mb-6">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{content.estimatedTime} min read</span>
                </div>
                <div className="flex items-center gap-1">
                  <Eye className="w-4 h-4" />
                  <span>{content.viewCount} views</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  <span>{new Date(content.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Start Reading Button */}
              <button
                onClick={startReading}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors"
              >
                <BookOpen className="w-5 h-5" />
                Start Reading
              </button>
            </div>
          </div>
        </div>

        {/* Content Type Specific Details */}
        {content.contentType === 'BOOK' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Book Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              {content.chapterCount && (
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {content.chapterCount}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Chapters</div>
                </div>
              )}
              {content.totalWords && (
                <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {content.totalWords.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Words</div>
                </div>
              )}
              <div className="text-center p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {content.estimatedTime}
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">Minutes</div>
              </div>
            </div>

            {content.chapters && content.chapters.length > 0 && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3">Table of Contents</h3>
                <div className="space-y-2">
                  {content.chapters.slice(0, 5).map((chapter) => (
                    <div key={chapter.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 w-8">
                        {chapter.order}
                      </span>
                      <span className="text-gray-900 dark:text-white">{chapter.title}</span>
                    </div>
                  ))}
                  {content.chapters.length > 5 && (
                    <div className="text-center py-2">
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        +{content.chapters.length - 5} more chapters
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {content.contentType === 'ARTICLE' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Article Details</h2>
            
            {content.category && (
              <div className="mb-4">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Category: </span>
                <span className="text-gray-900 dark:text-white">{content.category}</span>
              </div>
            )}

            {content.readingLevel && (
              <div className="mb-4">
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Reading Level: </span>
                <span className="text-gray-900 dark:text-white">{content.readingLevel}</span>
              </div>
            )}

            {content.tags && content.tags.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Tag className="w-4 h-4 text-gray-500" />
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Tags</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {content.tags.map((tag, index) => (
                    <span
                      key={index}
                      className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 text-sm rounded-full"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {content.contentType === 'NEWSLETTER' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">Newsletter Details</h2>
            
            <div className="flex items-center gap-3 mb-4">
              <Mail className="w-5 h-5 text-blue-600" />
              <div>
                <div className="font-medium text-gray-900 dark:text-white">
                  {content.newsletterName || 'Newsletter'}
                </div>
                {content.issueNumber && (
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Issue #{content.issueNumber}
                  </div>
                )}
              </div>
            </div>

            {content.subscribeUrl && (
              <a
                href={content.subscribeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded-lg transition-colors"
              >
                <Mail className="w-4 h-4" />
                Subscribe to Newsletter
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  )
}