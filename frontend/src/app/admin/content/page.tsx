'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

interface Content {
  id: string;
  title: string;
  status: string;
  contentType: string;
  tier: string;
  viewCount: number;
  author: {
    username: string;
  };
  createdAt: string;
}

export default function AdminContent() {
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadContent = async () => {
      try {
        const response = await apiClient.get('/api/admin/content');
        setContent(response.data);
      } catch (error) {
        console.error('Failed to load content:', error);
      } finally {
        setLoading(false);
      }
    };

    loadContent();
  }, []);

  const updateContentStatus = async (contentId: string, status: string) => {
    try {
      await apiClient.patch(`/api/admin/content/${contentId}`, { status });
      setContent(content.map(item => 
        item.id === contentId ? { ...item, status } : item
      ));
    } catch (error) {
      console.error('Failed to update content status:', error);
    }
  };

  const deleteContent = async (contentId: string) => {
    if (!confirm('Are you sure you want to delete this content?')) return;
    
    try {
      await apiClient.delete(`/api/admin/content/${contentId}`);
      setContent(content.filter(item => item.id !== contentId));
    } catch (error) {
      console.error('Failed to delete content:', error);
    }
  };

  if (loading) {
    return <div className="text-center">Loading content...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground mb-8">Content Management</h1>

      <div className="bg-secondary rounded-lg border border-border overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Title</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Author</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Type</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Views</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {content.map((item) => (
              <tr key={item.id}>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-foreground">{item.title}</div>
                  <div className="text-sm text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-foreground">
                  {item.author.username}
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                    {item.contentType}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <select
                    value={item.status}
                    onChange={(e) => updateContentStatus(item.id, e.target.value)}
                    className="text-sm bg-background border border-border rounded px-2 py-1"
                  >
                    <option value="DRAFT">Draft</option>
                    <option value="PUBLISHED">Published</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </td>
                <td className="px-6 py-4 text-sm text-foreground">
                  {item.viewCount}
                </td>
                <td className="px-6 py-4 space-x-2">
                  <button className="text-sm text-blue-500 hover:text-blue-700">
                    Edit
                  </button>
                  <button 
                    onClick={() => deleteContent(item.id)}
                    className="text-sm text-red-500 hover:text-red-700"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}