'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { apiClient } from '@/lib/api';

interface Highlight {
  id: string;
  text: string;
  color: string;
  note?: string;
  createdAt: string;
  content: {
    title: string;
    id: string;
  };
}

export default function HighlightsPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    loadHighlights();
  }, []);

  const loadHighlights = async () => {
    try {
      const response = await apiClient.get('/api/highlights') as { data?: { highlights: Highlight[] } };
      setHighlights(response.data?.highlights || []);
    } catch (error) {
      console.error('Failed to load highlights:', error);
      setHighlights([]);
    } finally {
      setLoading(false);
    }
  };

  const deleteHighlight = async (id: string) => {
    try {
      await apiClient.delete(`/api/highlights/${id}`);
      setHighlights(highlights.filter(h => h.id !== id));
    } catch (error) {
      console.error('Failed to delete highlight:', error);
    }
  };

  const filteredHighlights = highlights.filter(highlight => {
    if (filter === 'all') return true;
    return highlight.color === filter;
  });

  const colorMap = {
    yellow: 'bg-yellow-200 border-yellow-300',
    green: 'bg-green-200 border-green-300',
    blue: 'bg-blue-200 border-blue-300',
    pink: 'bg-pink-200 border-pink-300',
  };

  return (
    <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">My Highlights</h1>
            <p className="text-muted-foreground mt-2">Review and manage your reading highlights</p>
          </div>

          <div className="mb-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex gap-2">
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  filter === 'all' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-secondary text-foreground hover:bg-muted'
                }`}
              >
                All ({highlights.length})
              </button>
              <button
                onClick={() => setFilter('yellow')}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  filter === 'yellow' 
                    ? 'bg-yellow-500 text-white' 
                    : 'bg-yellow-200 text-yellow-800 hover:bg-yellow-300'
                }`}
              >
                Yellow
              </button>
              <button
                onClick={() => setFilter('green')}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  filter === 'green' 
                    ? 'bg-green-500 text-white' 
                    : 'bg-green-200 text-green-800 hover:bg-green-300'
                }`}
              >
                Green
              </button>
              <button
                onClick={() => setFilter('blue')}
                className={`px-3 py-1 rounded-full text-sm transition-colors ${
                  filter === 'blue' 
                    ? 'bg-blue-500 text-white' 
                    : 'bg-blue-200 text-blue-800 hover:bg-blue-300'
                }`}
              >
                Blue
              </button>
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading highlights...</p>
            </div>
          ) : filteredHighlights.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No highlights found</h3>
              <p className="text-muted-foreground">Start reading and highlighting content to see them here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredHighlights.map((highlight) => (
                <div
                  key={highlight.id}
                  className={`p-4 rounded-lg border-l-4 ${colorMap[highlight.color as keyof typeof colorMap] || 'bg-gray-100 border-gray-300'}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <blockquote className="text-foreground font-medium mb-2" aria-label="Highlighted text">
                        &quot;{highlight.text}&quot;
                      </blockquote>
                      
                      {highlight.note && (
                        <div className="bg-background/50 rounded p-3 mb-3">
                          <p className="text-sm text-muted-foreground mb-1">Note:</p>
                          <p className="text-foreground">{highlight.note}</p>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span>From: {highlight.content.title}</span>
                        <span>•</span>
                        <span>{new Date(highlight.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => deleteHighlight(highlight.id)}
                        className="p-2 text-muted-foreground hover:text-red-500 transition-colors"
                        title="Delete highlight"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
    </div>
  );
}