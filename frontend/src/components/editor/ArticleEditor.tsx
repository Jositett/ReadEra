'use client'

import { useState, useEffect } from 'react'
import { FileText, Save, Eye, Edit, Image as ImageIcon } from 'lucide-react'
import { RichTextEditor } from './RichTextEditor'
import { MediaManager } from './MediaManager'
import { useAutoSave } from '@/hooks/useAutoSave'

interface ArticleEditorProps {
  content?: any
  onSave: (data: any) => Promise<void>
  mode: 'create' | 'edit'
}

export function ArticleEditor({ content, onSave, mode }: ArticleEditorProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [articleContent, setArticleContent] = useState('')
  const [tags, setTags] = useState('')
  const [previewMode, setPreviewMode] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showMediaManager, setShowMediaManager] = useState(false)
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true)

  useEffect(() => {
    if (content) {
      setTitle(content.title || '')
      setDescription(content.description || '')
      setArticleContent(content.content || '')
      setTags(content.metadata?.tags?.join(', ') || '')
    }
  }, [content])

  // Auto-save functionality
  const { isSaving } = useAutoSave({
    data: { title, description, content: articleContent, tags },
    onSave: async (data) => {
      if (mode === 'edit' && data.title && data.content) {
        await onSave({
          title: data.title,
          description: data.description,
          content: data.content,
          contentType: 'ARTICLE',
          metadata: {
            tags: data.tags.split(',').map((tag: string) => tag.trim()).filter(Boolean)
          }
        })
      }
    },
    enabled: autoSaveEnabled && mode === 'edit'
  })

  const handleSave = async () => {
    if (!title || !articleContent) {
      alert('Please fill in title and content')
      return
    }

    setSaving(true)
    try {
      await onSave({
        title,
        description,
        content: articleContent,
        contentType: 'ARTICLE',
        metadata: {
          tags: tags.split(',').map(tag => tag.trim()).filter(Boolean)
        }
      })
    } catch (error) {
      console.error('Save error:', error)
      alert('Failed to save article')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <FileText className="h-8 w-8 text-primary mr-3" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {mode === 'create' ? 'Create Article' : 'Edit Article'}
            </h1>
            <p className="text-muted-foreground">Write and publish articles with rich formatting</p>
          </div>
        </div>
        <button
          onClick={() => setPreviewMode(!previewMode)}
          className="flex items-center px-3 py-2 rounded bg-muted text-muted-foreground hover:bg-muted/80"
        >
          {previewMode ? <Edit className="h-4 w-4 mr-2" /> : <Eye className="h-4 w-4 mr-2" />}
          {previewMode ? 'Edit' : 'Preview'}
        </button>
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        {!previewMode ? (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Enter article title"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Brief description of the article"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-foreground">
                  Content *
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowMediaManager(true)}
                    className="flex items-center px-2 py-1 text-xs bg-muted hover:bg-muted/80 rounded"
                  >
                    <ImageIcon className="h-3 w-3 mr-1" />
                    Media
                  </button>
                  <label className="flex items-center text-xs">
                    <input
                      type="checkbox"
                      checked={autoSaveEnabled}
                      onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                      className="mr-1"
                    />
                    Auto-save
                  </label>
                </div>
              </div>
              <RichTextEditor
                content={articleContent}
                onChange={setArticleContent}
                placeholder="Write your article content here..."
              />
              {(isSaving || saving) && (
                <p className="text-xs text-muted-foreground mt-1">
                  {isSaving ? 'Auto-saving...' : 'Saving...'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Tags
              </label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="technology, programming, tutorial (comma-separated)"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="border-b border-border pb-4">
              <h1 className="text-2xl font-bold text-foreground mb-2">{title || 'Article Title'}</h1>
              {description && (
                <p className="text-muted-foreground">{description}</p>
              )}
            </div>
            <div className="prose max-w-none">
              <div className="whitespace-pre-wrap text-foreground">
                {articleContent || 'Article content will appear here...'}
              </div>
            </div>
            {tags && (
              <div className="flex flex-wrap gap-2 pt-4 border-t border-border">
                {tags.split(',').map((tag, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 bg-primary/10 text-primary text-sm rounded"
                  >
                    {tag.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={saving || !title || !articleContent}
          className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          <Save className="h-4 w-4 mr-2" />
          {saving ? 'Saving...' : mode === 'create' ? 'Publish Article' : 'Update Article'}
        </button>
      </div>

      {showMediaManager && (
        <MediaManager
          onSelect={(file) => {
            // Insert image into editor - this would need editor instance access
            console.log('Selected file:', file)
            setShowMediaManager(false)
          }}
          onClose={() => setShowMediaManager(false)}
          allowedTypes={['image/*']}
        />
      )}
    </div>
  )
}