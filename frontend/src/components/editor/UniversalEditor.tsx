'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { BookEditor } from './BookEditor'
import { ArticleEditor } from './ArticleEditor'
import { NewsletterEditor } from './NewsletterEditor'
import { VersionControl } from './VersionControl'
import { CollaborationIndicators } from './CollaborationIndicators'
import { PublishingWorkflow } from './PublishingWorkflow'
import { GenericCover } from '../Landing/GenericCovers'
import { useCollaboration } from '@/hooks/useCollaboration'
import { Loader2, ArrowLeft, History, Send, Image, Upload, X, Save, Eye } from 'lucide-react'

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
  const [coverImage, setCoverImage] = useState<string | null>(null)
  const [uploadingCover, setUploadingCover] = useState(false)
  const [activeTab, setActiveTab] = useState<'editor' | 'versions' | 'publish'>('editor')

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
      setCoverImage(data.coverImage || null)
    } catch (error) {
      console.error('Failed to load content:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCoverUpload = async (file: File) => {
    setUploadingCover(true)
    try {
      const { apiClient } = await import('@/lib/api')
      const result = await apiClient.uploadCover(file)
      setCoverImage(result.url)
      return result.url
    } catch (error) {
      console.error('Failed to upload cover:', error)
      throw error
    } finally {
      setUploadingCover(false)
    }
  }

  const handleSave = async (data: any) => {
    try {
      const { apiClient } = await import('@/lib/api')
      
      // Include cover image in save data
      const saveData = { ...data, coverImage }
      
      if (mode === 'create') {
        const result = await apiClient.createContent(saveData)
        router.push(`/admin/edit/${result.id}`)
      } else {
        await apiClient.updateContent(contentId!, saveData)
        
        // Handle chapters for books using batch update
        if (data.chapters && contentType === 'BOOK') {
          await apiClient.batchUpdateChapters(contentId!, data.chapters)
        }
        
        // Broadcast changes to collaborators
        broadcastChange(saveData)
        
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
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <button
                onClick={() => router.back()}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <div className="h-6 w-px bg-border" />
              <h1 className="text-lg font-semibold text-foreground">
                {mode === 'create' ? `Create ${contentType.toLowerCase()}` : content?.title || 'Edit Content'}
              </h1>
            </div>
            
            <div className="flex items-center gap-3">
              {mode === 'edit' && (
                <CollaborationIndicators 
                  users={connectedUsers} 
                  isConnected={isConnected} 
                />
              )}
              
              <button
                onClick={() => content && router.push(`/read/${content.id}`)}
                className="flex items-center gap-2 px-3 py-2 text-sm bg-muted hover:bg-muted/80 rounded-lg transition-colors"
                disabled={mode === 'create'}
              >
                <Eye className="h-4 w-4" />
                Preview
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Cover Image Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-card border border-border rounded-lg p-6 sticky top-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Cover Image</h3>
              
              <div className="aspect-[3/4] mb-4 rounded-lg overflow-hidden border border-border">
                {coverImage ? (
                  <div className="relative h-full">
                    <img 
                      src={coverImage} 
                      alt="Cover" 
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => setCoverImage(null)}
                      className="absolute top-2 right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <GenericCover 
                    type={contentType} 
                    title={content?.title || `New ${contentType.toLowerCase()}`}
                    className="w-full h-full"
                  />
                )}
              </div>
              
              <div className="space-y-2">
                <label className="block">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) handleCoverUpload(file)
                    }}
                    className="hidden"
                    disabled={uploadingCover}
                  />
                  <div className="flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors cursor-pointer">
                    {uploadingCover ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    {uploadingCover ? 'Uploading...' : 'Upload Cover'}
                  </div>
                </label>
                
                {coverImage && (
                  <button
                    onClick={() => setCoverImage(null)}
                    className="w-full px-4 py-2 text-sm text-red-600 hover:text-red-700 transition-colors"
                  >
                    Remove Cover
                  </button>
                )}
              </div>
              
              {/* Quick Stats */}
              {content && (
                <div className="mt-6 pt-6 border-t border-border">
                  <h4 className="text-sm font-medium text-foreground mb-3">Quick Stats</h4>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex justify-between">
                      <span>Status:</span>
                      <span className={`px-2 py-1 rounded text-xs ${
                        content.status === 'PUBLISHED' ? 'bg-green-100 text-green-700' :
                        content.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {content.status}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Views:</span>
                      <span>{content.viewCount || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Reading Time:</span>
                      <span>{content.estimatedTime || 0} min</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            {/* Tab Navigation */}
            {mode === 'edit' && (
              <div className="flex items-center gap-1 mb-6 bg-muted p-1 rounded-lg">
                <button
                  onClick={() => setActiveTab('editor')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'editor' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Save className="h-4 w-4" />
                  Editor
                </button>
                <button
                  onClick={() => setActiveTab('versions')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'versions' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <History className="h-4 w-4" />
                  Versions
                </button>
                <button
                  onClick={() => setActiveTab('publish')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeTab === 'publish' 
                      ? 'bg-background text-foreground shadow-sm' 
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <Send className="h-4 w-4" />
                  Publish
                </button>
              </div>
            )}

            {/* Tab Content */}
            {activeTab === 'editor' && (
              <div>
                {contentType === 'BOOK' && <BookEditor {...editorProps} />}
                {contentType === 'ARTICLE' && <ArticleEditor {...editorProps} />}
                {contentType === 'NEWSLETTER' && <NewsletterEditor {...editorProps} />}
              </div>
            )}
            
            {activeTab === 'versions' && mode === 'edit' && (
              <VersionControl
                contentId={contentId!}
                onRestore={handleVersionRestore}
              />
            )}
            
            {activeTab === 'publish' && mode === 'edit' && (
              <PublishingWorkflow
                contentId={contentId}
                currentStatus={content?.status || 'DRAFT'}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}