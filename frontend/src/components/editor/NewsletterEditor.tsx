'use client'

import { useState, useEffect } from 'react'
import { Mail, Save, Eye, Edit, Send } from 'lucide-react'

interface NewsletterEditorProps {
  content?: any
  onSave: (data: any) => Promise<void>
  mode: 'create' | 'edit'
}

export function NewsletterEditor({ content, onSave, mode }: NewsletterEditorProps) {
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('')
  const [newsletterContent, setNewsletterContent] = useState('')
  const [template, setTemplate] = useState('default')
  const [previewMode, setPreviewMode] = useState(false)
  const [saving, setSaving] = useState(false)

  const templates = [
    { id: 'default', name: 'Default', description: 'Clean and simple layout' },
    { id: 'modern', name: 'Modern', description: 'Contemporary design with accent colors' },
    { id: 'minimal', name: 'Minimal', description: 'Text-focused minimal design' },
  ]

  useEffect(() => {
    if (content) {
      setTitle(content.title || '')
      setSubject(content.metadata?.subject || '')
      setNewsletterContent(content.content || '')
      setTemplate(content.metadata?.template || 'default')
    }
  }, [content])

  const handleSave = async (isDraft = false) => {
    if (!title || !subject || !newsletterContent) {
      alert('Please fill in all required fields')
      return
    }

    setSaving(true)
    try {
      await onSave({
        title,
        content: newsletterContent,
        contentType: 'NEWSLETTER',
        status: isDraft ? 'DRAFT' : 'PUBLISHED',
        metadata: {
          subject,
          template
        }
      })
    } catch (error) {
      console.error('Save error:', error)
      alert('Failed to save newsletter')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <Mail className="h-8 w-8 text-primary mr-3" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              {mode === 'create' ? 'Create Newsletter' : 'Edit Newsletter'}
            </h1>
            <p className="text-muted-foreground">Design and publish email newsletters</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="bg-card border border-border rounded-lg p-6">
            {!previewMode ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Newsletter Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Weekly Tech Update #42"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Email Subject *
                  </label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="🚀 This week in tech: AI breakthroughs and more"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Content *
                  </label>
                  <textarea
                    value={newsletterContent}
                    onChange={(e) => setNewsletterContent(e.target.value)}
                    rows={15}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono"
                    placeholder="Write your newsletter content here..."
                    required
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Use HTML or Markdown for formatting
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white border rounded-lg p-6 max-w-2xl mx-auto">
                <div className="border-b pb-4 mb-6">
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    {title || 'Newsletter Title'}
                  </h1>
                  <p className="text-gray-600 text-sm">
                    Subject: {subject || 'Email subject line'}
                  </p>
                </div>
                <div className="prose max-w-none">
                  <div className="whitespace-pre-wrap text-gray-900">
                    {newsletterContent || 'Newsletter content will appear here...'}
                  </div>
                </div>
                <div className="border-t pt-4 mt-6 text-center">
                  <p className="text-xs text-gray-500">
                    ReadEra Newsletter • Unsubscribe • View in browser
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Template</h3>
            <div className="space-y-3">
              {templates.map((tmpl) => (
                <label key={tmpl.id} className="flex items-start space-x-3 cursor-pointer">
                  <input
                    type="radio"
                    name="template"
                    value={tmpl.id}
                    checked={template === tmpl.id}
                    onChange={(e) => setTemplate(e.target.value)}
                    className="mt-1"
                  />
                  <div>
                    <div className="font-medium text-foreground">{tmpl.name}</div>
                    <div className="text-sm text-muted-foreground">{tmpl.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Actions</h3>
            <div className="space-y-3">
              <button
                onClick={() => handleSave(true)}
                disabled={saving || !title || !subject || !newsletterContent}
                className="w-full flex items-center justify-center px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/5 transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Draft
              </button>
              <button
                onClick={() => handleSave(false)}
                disabled={saving || !title || !subject || !newsletterContent}
                className="w-full flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <Send className="h-4 w-4 mr-2" />
                {saving ? 'Publishing...' : mode === 'create' ? 'Publish Newsletter' : 'Update Newsletter'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}