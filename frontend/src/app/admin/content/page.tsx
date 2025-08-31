'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Search, Edit, Trash2, Eye, BookOpen, FileText, Mail } from 'lucide-react'

interface ContentItem {
  id: string
  title: string
  slug: string
  contentType: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  author: string | { id: string; username: string; avatar?: string }
  createdAt: string
  updatedAt: string
  viewCount: number
}

export default function ContentDashboard() {
  const router = useRouter()
  const [content, setContent] = useState<ContentItem[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    loadContent()
  }, [])

  const loadContent = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const response = await apiClient.getContent()
      console.log('API Response:', response)
      setContent(response || [])
    } catch (error) {
      console.error('Failed to load content:', error)
      setContent([])
    } finally {
      setLoading(false)
    }
  }

  const filteredContent = content.filter((item: ContentItem) => {
    const authorName = typeof item.author === 'string' ? item.author : item.author.username
    const matchesSearch = item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         authorName.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'all' || item.contentType === filterType
    const matchesStatus = filterStatus === 'all' || item.status === filterStatus
    
    return matchesSearch && matchesType && matchesStatus
  })

  const getContentIcon = (type: string) => {
    switch (type) {
      case 'BOOK': return <BookOpen className="h-4 w-4" />
      case 'ARTICLE': return <FileText className="h-4 w-4" />
      case 'NEWSLETTER': return <Mail className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED': return 'text-green-600 bg-green-100'
      case 'DRAFT': return 'text-yellow-600 bg-yellow-100'
      case 'ARCHIVED': return 'text-gray-600 bg-gray-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return
    
    try {
      const { apiClient } = await import('@/lib/api')
      // Find the content item to get its slug
      const item = content.find(c => c.id === id)
      if (!item) return
      
      // Use the actual slug from the content item
      await apiClient.deleteContent(item.slug)
      setContent((prev: ContentItem[]) => prev.filter((item: ContentItem) => item.id !== id))
    } catch (error) {
      console.error('Failed to delete content:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Content Management</h1>
          <p className="text-muted-foreground">Manage your books, articles, and newsletters</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadContent}
            className="flex items-center px-3 py-2 border border-border rounded-lg hover:bg-muted"
            title="Refresh"
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            onClick={() => router.push('/admin/create/article')}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Article
          </button>
          <button
            onClick={() => router.push('/admin/create/book')}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Book
          </button>
          <button
            onClick={() => router.push('/admin/create/newsletter')}
            className="flex items-center px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Newsletter
          </button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search content..."
              value={searchTerm}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <select
            value={filterType}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFilterType(e.target.value)}
            className="px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Types</option>
            <option value="BOOK">Books</option>
            <option value="ARTICLE">Articles</option>
            <option value="NEWSLETTER">Newsletters</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="all">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-medium">Title</th>
                <th className="text-left py-3 px-4 font-medium">Type</th>
                <th className="text-left py-3 px-4 font-medium">Status</th>
                <th className="text-left py-3 px-4 font-medium">Author</th>
                <th className="text-left py-3 px-4 font-medium">Views</th>
                <th className="text-left py-3 px-4 font-medium">Updated</th>
                <th className="text-left py-3 px-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredContent.map((item: ContentItem) => (
                <tr key={item.id} className="border-b border-border hover:bg-muted/50">
                  <td className="py-3 px-4">
                    <div className="font-medium">{item.title}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      {getContentIcon(item.contentType)}
                      <span className="text-sm">{item.contentType}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">
                    {typeof item.author === 'string' ? item.author : item.author.username}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">
                    {item.viewCount}
                  </td>
                  <td className="py-3 px-4 text-sm text-muted-foreground">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => router.push(`/read/${item.id}?from=admin`)}
                        className="p-1 hover:bg-muted rounded"
                        title="View"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => router.push(`/admin/edit/${item.id}`)}
                        className="p-1 hover:bg-muted rounded"
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(item.id)}
                        className="p-1 hover:bg-muted rounded text-red-600"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredContent.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No content found matching your criteria.
          </div>
        )}
      </div>
    </div>
  )
}