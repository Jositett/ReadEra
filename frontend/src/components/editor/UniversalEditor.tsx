'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BookEditor } from './BookEditor'
import { ArticleEditor } from './ArticleEditor'
import { NewsletterEditor } from './NewsletterEditor'
import { VersionControl } from './VersionControl'
import { CollaborationIndicators } from './CollaborationIndicators'
import { PublishingWorkflow } from './PublishingWorkflow'
import { useCollaboration } from '@/hooks/useCollaboration'
import { Loader2, ArrowLeft, History, Users, Send } from 'lucide-react'

interface UniversalEditorProps {
  contentId?: string
  contentType: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  mode: 'create' | 'edit'
}

export function UniversalEditor({ contentId, contentType, mode }: UniversalEditorProps) {
  const router = useRouter()
  const [content, setContent] = useState<any>(null)
  const [loading, setLoading] = useState(mode === 'edit')
  const [showVersions, setShowVersions] = useState(false)
  const [showPublishing, setShowPublishing] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)

  // Real-time collaboration
  const { connectedUsers, isConnected, broadcastChange, createVersion } = useCollaboration({
    contentId: contentId || '',
    userId: currentUser?.id || '',
    userName: currentUser?.username || '',
    onContentChange: (data) => {
      // Handle real-time content updates
      console.log('Content changed by collaborator:', data)
    },
    enabled: mode === 'edit' && !!contentId
  })

  useEffect(() => {
    loadCurrentUser()
    if (mode === 'edit' && contentId) {
      loadContent()
    }
  }, [contentId, mode])

  const loadCurrentUser = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const user = await apiClient.getCurrentUser()
      setCurrentUser(user)
    } catch (error) {
      console.error('Failed to load current user:', error)
    }
  }

  const loadContent = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const data = await apiClient.getContentById(contentId!)
      
      // Load chapters for books
      if (data.contentType === 'BOOK') {
        try {
          const chapters = await apiClient.getChaptersByContent(contentId!)
          data.chapters = chapters.sort((a: any, b: any) => a.order - b.order)
        } catch (chapterError) {
          console.warn('Failed to load chapters:', chapterError)
          data.chapters = []
        }
      }
      
      setContent(data)
    } catch (error) {
      console.error('Failed to load content:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async (data: any) => {
    try {
      const { apiClient } = await import('@/lib/api')
      
      if (mode === 'create') {
        const result = await apiClient.post('/api/content', data) as { data: { id: string } }
        router.push(`/admin/edit/${result.data.id}`)
      } else {
        await apiClient.put(`/api/content/${contentId}`, data)
        
        // Handle chapters for books
        if (data.chapters && contentType === 'BOOK') {
          for (const chapter of data.chapters) {
            if (chapter.id && !chapter.id.toString().startsWith('temp-')) {
              // Update existing chapter
              await apiClient.updateChapter(chapter.id, {
                title: chapter.title,
                body: chapter.body,
                metadata: chapter.metadata || {}
              })
            } else {
              // Create new chapter
              await apiClient.createChapter(contentId!, {
                title: chapter.title,
                body: chapter.body,
                order: chapter.order
              })
            }
          }
        }
        
        // Broadcast changes to collaborators
        broadcastChange(data)
        
        // Create version if significant changes
        if (data.title !== content?.title || data.content !== content?.content) {
          await createVersion('Content updated')
        }
      }
    } catch (error) {
      console.error('Failed to save content:', error)
      throw error
    }
  }

  const handleStatusChange = async (status: string, options?: any) => {
    try {
      const { apiClient } = await import('@/lib/api')
      await apiClient.put(`/api/content/${contentId}`, { status, ...options })
      setContent((prev: any) => ({ ...prev, status }))
      await createVersion(`Status changed to ${status}`)
    } catch (error) {
      console.error('Failed to update status:', error)
      throw error
    }
  }

  const handleVersionRestore = async (version: any) => {
    try {
      const { apiClient } = await import('@/lib/api')
      await apiClient.put(`/api/content/${contentId}`, version.content)
      setContent(version.content)
      await createVersion(`Restored to version ${version.version}`)
    } catch (error) {
      console.error('Failed to restore version:', error)
      throw error
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </div>
    )
  }

  const editorProps = {
    content,
    onSave: handleSave,
    mode
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => router.back()}
            className="flex items-center text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </button>
          
          <div className="flex items-center gap-4">
            {mode === 'edit' && (
              <>
                <CollaborationIndicators 
                  users={connectedUsers} 
                  isConnected={isConnected} 
                />
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowVersions(!showVersions)}
                    className={`flex items-center gap-2 px-3 py-2 rounded ${
                      showVersions ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    <History className="h-4 w-4" />
                    Versions
                  </button>
                  
                  <button
                    onClick={() => setShowPublishing(!showPublishing)}
                    className={`flex items-center gap-2 px-3 py-2 rounded ${
                      showPublishing ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted/80'
                    }`}
                  >
                    <Send className="h-4 w-4" />
                    Publish
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          {contentType === 'BOOK' && <BookEditor {...editorProps} />}
          {contentType === 'ARTICLE' && <ArticleEditor {...editorProps} />}
          {contentType === 'NEWSLETTER' && <NewsletterEditor {...editorProps} />}
        </div>
        
        {mode === 'edit' && (showVersions || showPublishing) && (
          <div className="space-y-6">
            {showVersions && (
              <VersionControl
                contentId={contentId!}
                onRestore={handleVersionRestore}
              />
            )}
            
            {showPublishing && (
              <PublishingWorkflow
                contentId={contentId}
                currentStatus={content?.status || 'DRAFT'}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}