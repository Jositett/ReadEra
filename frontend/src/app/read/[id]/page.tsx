'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { apiClient } from '@/lib/api'
import { UnifiedReader } from '@/components/Reader/UnifiedReader'
import { useAuth } from '@/lib/auth'

interface Content {
  id: string
  title: string
  content: string
  author: { username: string }
  estimatedTime: number
  contentType: string
}

export default function ReadPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [content, setContent] = useState<Content | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return

    const fetchContent = async () => {
      try {
        const response = await apiClient.get(`/api/content/id/${id}`)
        setContent(response.content)
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load content')
      } finally {
        setLoading(false)
      }
    }

    fetchContent()
  }, [id, user])

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Please log in to read content</h1>
          <a href="/login" className="text-blue-600 hover:underline">
            Go to Login
          </a>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (error || !content) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Content not found</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <a href="/library" className="text-blue-600 hover:underline">
            Back to Library
          </a>
        </div>
      </div>
    )
  }

  return <UnifiedReader content={content} />
}