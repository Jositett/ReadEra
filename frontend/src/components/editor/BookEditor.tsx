'use client'

import { useState, useEffect } from 'react'
import { BookOpen, Save, Plus, Edit3, Trash2 } from 'lucide-react'

interface BookEditorProps {
  content?: any
  onSave: (data: any) => Promise<void>
  mode: 'create' | 'edit'
}

export function BookEditor({ content, onSave, mode }: BookEditorProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [author, setAuthor] = useState('')
  const [chapters, setChapters] = useState<any[]>([])
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (content) {
      setTitle(content.title || '')
      setDescription(content.description || '')
      setAuthor(content.metadata?.author || content.author?.username || '')
      
      // Handle chapters - ensure they have proper structure
      const loadedChapters = (content.chapters || []).map((chapter: any, index: number) => ({
        id: chapter.id,
        title: chapter.title || `Chapter ${index + 1}`,
        content: chapter.body || chapter.content || '',
        order: chapter.order || index + 1,
        wordCount: chapter.wordCount || 0,
        readingTime: chapter.readingTime || 0
      }))
      
      setChapters(loadedChapters)
    }
  }, [content])

  const handleSave = async () => {
    if (!title || !author) {
      alert('Please fill in title and author')
      return
    }

    setSaving(true)
    try {
      // Prepare chapters with proper structure for API
      const formattedChapters = chapters.map((chapter, index) => ({
        id: chapter.id && !chapter.id.startsWith('temp-') ? chapter.id : undefined,
        title: chapter.title,
        body: chapter.content,
        order: index + 1,
        slug: chapter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
        metadata: {}
      }))

      await onSave({
        title,
        description,
        contentType: 'BOOK',
        metadata: { author },
        chapters: formattedChapters
      })
    } catch (error) {
      console.error('Save error:', error)
      alert('Failed to save book')
    } finally {
      setSaving(false)
    }
  }

  const addChapter = () => {
    const newChapter = {
      id: `temp-${Date.now()}`,
      title: `Chapter ${chapters.length + 1}`,
      content: '',
      order: chapters.length + 1,
      wordCount: 0,
      readingTime: 0
    }
    setChapters([...chapters, newChapter])
    setSelectedChapter(chapters.length)
  }

  const updateChapter = (index: number, field: string, value: string) => {
    const updated = [...chapters]
    updated[index] = { ...updated[index], [field]: value }
    
    if (field === 'content') {
      const wordCount = value.split(/\s+/).filter(word => word.length > 0).length
      updated[index].wordCount = wordCount
      updated[index].readingTime = Math.ceil(wordCount / 200)
    }
    
    setChapters(updated)
  }

  const deleteChapter = (index: number) => {
    if (confirm('Are you sure you want to delete this chapter?')) {
      const updated = chapters.filter((_, i) => i !== index)
      setChapters(updated)
      setSelectedChapter(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center">
        <BookOpen className="h-8 w-8 text-primary mr-3" />
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {mode === 'create' ? 'Create Book' : 'Edit Book'}
          </h1>
          <p className="text-muted-foreground">Manage book metadata and chapters</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Book Metadata */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">Book Details</h3>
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
                placeholder="Book title"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Author *
              </label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Author name"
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
                rows={4}
                className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Book description"
              />
            </div>

            <button
              onClick={handleSave}
              disabled={saving || !title || !author}
              className="w-full flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : mode === 'create' ? 'Create Book' : 'Update Book'}
            </button>
          </div>
        </div>

        {/* Chapter List */}
        <div className="bg-card border border-border rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Chapters</h3>
            <button
              onClick={addChapter}
              className="flex items-center px-3 py-1 text-sm bg-primary text-primary-foreground rounded hover:bg-primary/90"
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Chapter
            </button>
          </div>

          <div className="space-y-2 max-h-96 overflow-y-auto">
            {chapters.map((chapter, index) => (
              <div
                key={chapter.id || index}
                className={`p-3 border rounded cursor-pointer transition-colors ${
                  selectedChapter === index
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:bg-muted/50'
                }`}
                onClick={() => setSelectedChapter(index)}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium text-foreground">{chapter.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {chapter.wordCount} words • {chapter.readingTime} min read
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteChapter(index)
                    }}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {chapters.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                No chapters yet. Click "Add Chapter" to get started.
              </div>
            )}
          </div>
        </div>

        {/* Chapter Editor */}
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            {selectedChapter !== null ? 'Edit Chapter' : 'Select Chapter'}
          </h3>

          {selectedChapter !== null && chapters[selectedChapter] ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Chapter Title
                </label>
                <input
                  type="text"
                  value={chapters[selectedChapter].title}
                  onChange={(e) => updateChapter(selectedChapter, 'title', e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  placeholder="Chapter title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Content
                </label>
                <textarea
                  value={chapters[selectedChapter].content}
                  onChange={(e) => updateChapter(selectedChapter, 'content', e.target.value)}
                  rows={15}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono text-sm"
                  placeholder="Chapter content..."
                />
              </div>
            </div>
          ) : (
            <div className="text-center text-muted-foreground py-8">
              Select a chapter from the list to edit its content.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}