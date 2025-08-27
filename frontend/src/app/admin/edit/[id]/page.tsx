'use client'

import { useEffect, useState } from 'react'
import { UniversalEditor } from '@/components/editor/UniversalEditor'
import { Loader2 } from 'lucide-react'

interface EditPageProps {
  params: { id: string }
}

export default function EditPage({ params }: EditPageProps) {
  const [contentType, setContentType] = useState<'BOOK' | 'ARTICLE' | 'NEWSLETTER' | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadContentType()
  }, [params.id])

  const loadContentType = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const content = await apiClient.getContentById(params.id)
      setContentType(content.contentType)
    } catch (error) {
      console.error('Failed to load content type:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!contentType) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">Content not found</p>
      </div>
    )
  }

  return (
    <UniversalEditor
      contentId={params.id}
      contentType={contentType}
      mode="edit"
    />
  )
}