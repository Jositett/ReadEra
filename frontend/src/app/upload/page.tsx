'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { apiClient } from '@/lib/api';

export default function UploadPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState('ARTICLE');
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
  }, [user, authLoading, router]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      if (!title) {
        setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title) return;

    // Client-side validations to mirror backend constraints
    const allowedTypes = ['application/pdf', 'application/epub+zip', 'text/markdown', 'text/plain'];
    const maxSizeBytes = 50 * 1024 * 1024; // 50MB
    if (file && (!allowedTypes.includes(file.type) || file.size > maxSizeBytes)) {
      console.error('Invalid file. Check type/size.');
      return;
    }

    setUploading(true);
    try {
      await apiClient.uploadContent({
        file,
        title,
        description,
        contentType,
      });
      router.push('/library');
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Upload Content</h1>
          <p className="text-muted-foreground mt-2">Share your content with the community</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2" htmlFor="fileInput">
              File
            </label>
            <input
              id="fileInput"
              type="file"
              accept=".pdf,.epub,.md,.txt"
              onChange={handleFileChange}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              required
              aria-describedby="fileHelp"
              title="Choose a file to upload"
            />
            <p id="fileHelp" className="text-xs text-muted-foreground mt-1">
              Supported formats: PDF, EPUB, Markdown, Text
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2" htmlFor="titleInput">
              Title
            </label>
            <input
              id="titleInput"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              required
              placeholder="Enter a title for your content"
              title="Enter a title for your content"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2" htmlFor="descriptionInput">
              Description
            </label>
            <textarea
              id="descriptionInput"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              placeholder="Describe the content (optional)"
              title="Describe the content (optional)"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2" htmlFor="contentTypeSelect">
              Content Type
            </label>
            <select
              id="contentTypeSelect"
              value={contentType}
              onChange={(e) => setContentType(e.target.value)}
              className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              title="Select the type of content"
            >
              <option value="ARTICLE">Article</option>
              <option value="BOOK">Book</option>
              <option value="NEWSLETTER">Newsletter</option>
            </select>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={!file || !title || uploading}
              className="flex-1 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {uploading ? 'Uploading...' : 'Upload Content'}
            </button>
            <button
              type="button"
              onClick={() => router.back()}
              className="px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}