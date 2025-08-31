'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';
import { GenericCover } from '@/components/Landing/GenericCovers';
import { getImageUrl } from '@/utils/imageUtils';

interface Content {
  id: string;
  title: string;
  description?: string;
  contentType: string;
  status: string;
  coverImage?: string;
  estimatedTime: number;
  viewCount: number;
  createdAt: string;
  author: {
    username: string;
  };
}

interface SearchHit {
  id: string;
  title: string;
  description?: string;
  author?: string;
  contentType?: string;
  tier?: string;
}

export default function LibraryPage() {
  const [content, setContent] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('all');
  const [tier, setTier] = useState('all');
  const [author, setAuthor] = useState('');
  const [debouncedTerm, setDebouncedTerm] = useState('');

  useEffect(() => {
    const id = setTimeout(() => setDebouncedTerm(searchTerm.trim()), 300);
    return () => clearTimeout(id);
  }, [searchTerm]);

  useEffect(() => {
    if (!debouncedTerm) {
      loadContent();
      return;
    }
    const run = async () => {
      setLoading(true);
      try {
        const res = await apiClient.search({
          q: debouncedTerm,
          type: filter !== 'all' ? filter.toUpperCase() : undefined,
          tier: tier !== 'all' ? tier.toUpperCase() : undefined,
          author: author || undefined,
        });
        const mapped = (res || []).map((r: SearchHit) => ({
          id: r.id,
          title: r.title,
          description: r.description || '',
          contentType: (r.contentType || (filter !== 'all' ? filter : 'article')).toUpperCase(),
          status: 'PUBLISHED',
          estimatedTime: 0,
          viewCount: 0,
          createdAt: new Date().toISOString(),
          author: { username: r.author || 'unknown' },
        }));
        setContent(mapped);
      } catch (e) {
        console.error('Search failed:', e);
      } finally {
        setLoading(false);
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedTerm, filter, tier, author]);

  const loadContent = async () => {
    try {
      const response = await apiClient.get('/api/content') as { content: Content[] };
      setContent(response.content || []);
    } catch (error) {
      console.error('Failed to load content:', error);
      setContent([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredContent = content;

  return (
    <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Content Library</h1>
            <p className="text-muted-foreground mt-2">Discover and manage your reading content</p>
          </div>

          <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search content..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <div>
              <label htmlFor="typeFilter" className="sr-only">Filter by type</label>
              <select
                id="typeFilter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                title="Filter by content type"
              >
                <option value="all">All Types</option>
                <option value="book">Books</option>
                <option value="article">Articles</option>
                <option value="newsletter">Newsletters</option>
              </select>
            </div>
            <div>
              <label htmlFor="tierFilter" className="sr-only">Filter by tier</label>
              <select
                id="tierFilter"
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                title="Filter by subscription tier"
              >
                <option value="all">All Tiers</option>
                <option value="free">Free</option>
                <option value="premium">Premium</option>
                <option value="pro">Pro</option>
              </select>
            </div>
            <div>
              <input
                type="text"
                placeholder="Filter by author username"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full px-4 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <p className="mt-4 text-muted-foreground">Loading content...</p>
            </div>
          ) : filteredContent.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <h3 className="text-lg font-medium text-foreground mb-2">No content found</h3>
              <p className="text-muted-foreground">Upload some content to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
              {filteredContent.map((item) => (
                <div key={item.id} className="bg-secondary rounded-lg overflow-hidden border border-border hover:shadow-md transition-shadow">
                  <div className="aspect-[3/4] relative">
                    {item.coverImage && item.coverImage !== '/images/covers/default-book.svg' ? (
                      <img 
                        src={getImageUrl(item.coverImage)}
                        alt={item.title}
                        className="w-full h-full object-contain bg-gray-100 dark:bg-gray-800"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          e.currentTarget.nextElementSibling?.classList.remove('hidden');
                        }}
                      />
                    ) : null}
                    <GenericCover 
                      type={item.contentType as 'BOOK' | 'ARTICLE' | 'NEWSLETTER'}
                      title={item.title}
                      className={`w-full h-full ${item.coverImage && item.coverImage !== '/images/covers/default-book.svg' ? 'hidden' : ''}`}
                    />
                  </div>
                  <div className="p-4 sm:p-6">
                    <div className="flex items-start justify-between mb-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                        {item.contentType}
                      </span>
                      <span className="text-xs text-muted-foreground flex-shrink-0">
                        {item.estimatedTime}min
                      </span>
                    </div>
                  
                  <h3 className="text-base sm:text-lg font-semibold text-foreground mb-2 line-clamp-2 leading-tight">
                    {item.title}
                  </h3>
                  
                  {item.description && (
                    <p className="text-muted-foreground text-sm mb-3 line-clamp-3">
                      {item.description}
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>by {item.author.username}</span>
                    <span className="uppercase">{item.contentType}</span>
                  </div>
                  
                    <div className="mt-4 flex flex-col xs:flex-row gap-2">
                      <a href={`/read/${item.id}?from=library`} className="flex-1 bg-primary text-primary-foreground px-3 py-2 rounded-md text-xs sm:text-sm hover:bg-primary/90 transition-colors text-center">
                        Read Now
                      </a>
                      <a href={`/content/${item.id}`} className="px-3 py-2 border border-border rounded-md text-xs sm:text-sm hover:bg-muted transition-colors text-center">
                        Details
                      </a>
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