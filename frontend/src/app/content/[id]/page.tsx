'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth'
import { Calendar, Clock, User, BookOpen, FileText, Mail, Eye, Tag } from 'lucide-react'
import { GenericCover } from '@/components/Landing/GenericCovers'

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
  coverImage?: string
  metadata?: any
  chapters?: any[]
}

export default function ContentDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const [content, setContent] = useState<ContentData | null>(null)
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
    } catch (error) {
      console.error('Failed to load content:', error)
      setError('Failed to load content')
    } finally {
      setLoading(false)
    }
  }

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'BOOK': return <BookOpen className="w-5 h-5" />
      case 'ARTICLE': return <FileText className="w-5 h-5" />
      case 'NEWSLETTER': return <Mail className="w-5 h-5" />
      default: return <FileText className="w-5 h-5" />
    }
  }

  const getContentTypeColor = (type: string) => {
    switch (type) {
      case 'BOOK': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'ARTICLE': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'NEWSLETTER': return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
    }
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Please log in</h1>
          <a href="/login" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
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
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error || 'The requested content could not be found.'}</p>
          <button
            onClick={() => router.push('/library')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Back to Library
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => router.push('/library')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Library
          </button>
        </div>

        {/* Content Details */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {/* Cover/Header Section */}
          <div className="p-8 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-700">
            <div className="flex items-start gap-6">
              {content.coverImage ? (
                <img
                  src={content.coverImage}
                  alt={content.title}
                  className="w-32 h-48 object-cover rounded-lg shadow-md"
                />
              ) : (
                <div className="w-32 h-48 rounded-lg shadow-md overflow-hidden">
                  <GenericCover 
                    type={content.contentType}
                    title={content.title}
                    className="w-full h-full"
                  />
                </div>
              )}
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getContentTypeColor(content.contentType)}`}>
                    {getContentIcon(content.contentType)}
                    {content.contentType}
                  </span>
                </div>
                
                <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">{content.title}</h1>
                
                <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400 mb-4">
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    {content.author.username}
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {content.estimatedTime} min read
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    {content.viewCount} views
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(content.createdAt).toLocaleDateString()}
                  </div>
                </div>

                {content.description && (
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{content.description}</p>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="p-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.push(`/read/${content.id}?from=details`)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
              >
                <BookOpen className="w-4 h-4" />
                Start Reading
              </button>
              
              {content.contentType === 'BOOK' && content.chapters && content.chapters.length > 0 && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  {content.chapters.length} chapters available
                </div>
              )}
            </div>
          </div>

          {/* Additional Info */}
          {content.metadata && Object.keys(content.metadata).length > 0 && (
            <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <h3 className="font-medium text-gray-900 dark:text-white mb-3">Additional Information</h3>
              <div className="space-y-2 text-sm">
                {content.metadata.tags && (
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-gray-500" />
                    <div className="flex flex-wrap gap-1">
                      {content.metadata.tags.map((tag: string, index: number) => (
                        <span key={index} className="px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded text-xs">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {content.metadata.issueNumber && (
                  <div className="text-gray-600 dark:text-gray-400">
                    Issue #{content.metadata.issueNumber}
                  </div>
                )}
                {content.metadata.newsletterName && (
                  <div className="text-gray-600 dark:text-gray-400">
                    Newsletter: {content.metadata.newsletterName}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}