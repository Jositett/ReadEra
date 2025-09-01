'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/components/ThemeProvider'
import { HeroSection } from '@/components/Landing/HeroSection'
import { ContentCard } from '@/components/Landing/ContentCard'
import { TrendingUp, Star, Clock, BookOpen } from 'lucide-react'
import { apiClient } from '@/lib/api'
import { getImageUrl } from '@/utils/imageUtils'

interface Content {
  id: string
  title: string
  description: string
  contentType: string
  status: string
  tier: string
  coverImage?: string
  authorId: string
  estimatedTime: number
  viewCount: number
  createdAt: string
  updatedAt: string
  author?: {
    username: string
  }
}

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth()
  const [content, setContent] = useState<Content[]>([])
  const [loadingContent, setLoadingContent] = useState(true)

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const response = await apiClient.getContent()
        setContent(response || [])
      } catch (error) {
        console.error('Failed to fetch content:', error)
        setContent([])
      } finally {
        setLoadingContent(false)
      }
    }

    fetchContent()
  }, [])

  if (isLoading || loadingContent) {
    return (
      <main className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-300">Loading content...</p>
        </div>
      </main>
    )
  }

  // Filter content by type and status
  const publishedContent = content.filter(item => item.status === 'PUBLISHED')
  const featuredContent = publishedContent.slice(0, 3)
  const trendingContent = publishedContent
    .sort((a, b) => b.viewCount - a.viewCount)
    .slice(0, 4)
  const popularContent = publishedContent
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  // Transform API content to component props
  const transformContent = (item: Content, options: { trending?: boolean, featured?: boolean } = {}) => ({
    id: item.id,
    title: item.title,
    author: item.author?.username || 'Unknown Author',
    description: item.description || 'No description available',
    readTime: item.estimatedTime || 5,
    coverImage: item.coverImage && item.coverImage !== '/images/covers/default-book.svg' ? getImageUrl(item.coverImage) : undefined,
    contentType: item.contentType as 'BOOK' | 'ARTICLE' | 'NEWSLETTER',
    trending: options.trending,
    featured: options.featured
  })

  return (
    <main className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
      {!isAuthenticated && <HeroSection />}
      
      {isAuthenticated && (
        <section className="py-12 bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-800 dark:via-gray-900 dark:to-blue-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Welcome back!</h1>
              <p className="text-xl text-gray-600 dark:text-gray-300">Continue your reading journey</p>
            </div>
            <div className="flex justify-center gap-4">
              <Link 
                href="/library" 
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                <BookOpen className="w-5 h-5 mr-2" />
                My Library
              </Link>
              <Link 
                href="/dashboard" 
                className="inline-flex items-center px-6 py-3 border-2 border-gray-300 text-gray-700 font-semibold rounded-lg hover:border-blue-600 hover:text-blue-600 transition-colors"
              >
                Dashboard
              </Link>
            </div>
          </div>
        </section>
      )}
      
      {/* Editor's Picks */}
      {featuredContent.length > 0 && (
        <section className="py-16 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Star className="w-6 h-6 text-amber-500" />
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Editor's Picks</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {featuredContent.map((item) => (
                <ContentCard key={item.id} {...transformContent(item, { featured: true })} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Trending Now */}
      {trendingContent.length > 0 && (
        <section className="py-16 bg-gray-50 dark:bg-gray-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <TrendingUp className="w-6 h-6 text-red-500" />
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Trending Now</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {trendingContent.map((item) => (
                <ContentCard key={item.id} {...transformContent(item, { trending: true })} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Popular Content */}
      {popularContent.length > 0 && (
        <section className="py-16 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3 mb-8">
              <Clock className="w-6 h-6 text-blue-500" />
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Latest Content</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {popularContent.map((item) => (
                <ContentCard key={item.id} {...transformContent(item)} />
              ))}
            </div>
            
            <div className="text-center mt-12">
              <Link 
                href="/library" 
                className="inline-flex items-center px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                View All Content
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Empty State */}
      {publishedContent.length === 0 && (
        <section className="py-16 bg-white dark:bg-gray-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <BookOpen className="w-16 h-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Content Available</h2>
            <p className="text-gray-600 dark:text-gray-300 mb-8">Check back soon for new content!</p>
            {isAuthenticated && (
              <Link 
                href="/library" 
                className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
              >
                Go to Library
              </Link>
            )}
          </div>
        </section>
      )}
    </main>
  )
}