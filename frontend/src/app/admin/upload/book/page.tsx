'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useDropzone } from 'react-dropzone';
import { BookOpen, Upload, Eye, Edit, Save, ArrowLeft, CheckCircle } from 'lucide-react';
import { processEPUB, type ProcessedContent } from '@/lib/contentProcessors';

interface BookMetadata {
  title: string;
  author: string;
  description: string;
  isbn?: string;
  publisher?: string;
  publishedDate?: string;
  language: string;
  coverImage?: string;
  estimatedReadTime?: number;
  chapters?: any[];
}

export default function BookUploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<BookMetadata>({
    title: '',
    author: '',
    description: '',
    language: 'en',
  });
  const [processing, setProcessing] = useState(false);
  const [previewMode, setPreviewMode] = useState<'metadata' | 'content'>('metadata');
  const [uploading, setUploading] = useState(false);
  const [extractedData, setExtractedData] = useState<ProcessedContent | null>(null);
  const [processingStatus, setProcessingStatus] = useState<string>('');

  const processFile = async (file: File) => {
    if (file.type === 'application/epub+zip' || file.name.endsWith('.epub')) {
      setProcessingStatus('Reading EPUB file...');
      try {
        const processed = await processEPUB(file);
        setExtractedData(processed);
        setProcessingStatus('EPUB processed successfully!');
        return processed;
      } catch (error) {
        console.error('EPUB processing failed:', error);
        setProcessingStatus('EPUB processing failed - will process on server');
        // Return basic metadata from filename
        const fileName = file.name.replace('.epub', '');
        const parts = fileName.split(' - ');
        return {
          title: parts[0] || fileName,
          author: parts[1] || 'Unknown Author',
          description: 'EPUB will be fully processed after upload',
          language: 'en',
          estimatedReadTime: Math.ceil(file.size / 10000),
        };
      }
    } else {
      // Basic metadata extraction from filename for PDFs
      const fileName = file.name.replace(/\.[^/.]+$/, '');
      const parts = fileName.split(' - ');
      
      return {
        title: parts[0] || fileName,
        author: parts[1] || '',
        description: '',
        language: 'en',
        estimatedReadTime: Math.ceil(file.size / 5000),
      };
    }
  };

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const uploadedFile = acceptedFiles[0];
    if (!uploadedFile) return;

    setFile(uploadedFile);
    setProcessing(true);

    try {
      const result = await processFile(uploadedFile);
      setMetadata(prev => ({
        ...prev,
        title: result.title || prev.title,
        author: result.author || prev.author,
        description: result.description || prev.description,
        isbn: result.isbn || prev.isbn,
        publisher: result.publisher || prev.publisher,
        publishedDate: result.publishedDate || prev.publishedDate,
        language: result.language || prev.language,
        coverImage: result.coverImage || prev.coverImage,
        estimatedReadTime: result.estimatedReadTime || prev.estimatedReadTime,
        chapters: result.chapters || prev.chapters,
      }));
    } catch (error) {
      console.error('Error processing file:', error);
      setProcessingStatus('Processing failed - will process on server');
      // Still set basic metadata from filename
      const fileName = uploadedFile.name.replace(/\.[^/.]+$/, '');
      const parts = fileName.split(' - ');
      setMetadata(prev => ({
        ...prev,
        title: parts[0] || fileName,
        author: parts[1] || prev.author,
        description: 'File will be processed after upload',
      }));
    } finally {
      setProcessing(false);
      setTimeout(() => setProcessingStatus(''), 3000); // Clear status after 3 seconds
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/epub+zip': ['.epub'],
      'application/pdf': ['.pdf'],
    },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
  });

  const handleUpload = async () => {
    if (!file || !metadata.title || !metadata.author) {
      alert('Please fill in required fields (title and author)');
      return;
    }

    setUploading(true);
    try {
      console.log('Starting upload...', { file: file.name, size: file.size, title: metadata.title });
      const { apiClient } = await import('@/lib/api');
      
      console.log('Calling upload API...');
      const result = await apiClient.uploadContent({
        file,
        title: metadata.title,
        description: metadata.description,
        contentType: 'BOOK',
        metadata: {
          author: metadata.author,
          isbn: metadata.isbn,
          publisher: metadata.publisher,
          publishedDate: metadata.publishedDate,
          language: metadata.language,
          estimatedReadTime: metadata.estimatedReadTime,
        },
        chapters: metadata.chapters,
      });
      
      console.log('Upload successful:', result);
      alert('Upload successful!');
      router.push('/admin/dashboard');
    } catch (error) {
      console.error('Upload error:', error);
      if (error instanceof Error && error.name === 'AbortError') {
        alert('Upload timed out. Please try with a smaller file.');
      } else {
        alert('Upload failed: ' + (error instanceof Error ? error.message : 'Unknown error'));
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <button
          onClick={() => router.back()}
          className="flex items-center text-muted-foreground hover:text-foreground mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Upload Options
        </button>
        <div className="flex items-center">
          <BookOpen className="h-8 w-8 text-primary mr-3" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Upload Book</h1>
            <p className="text-muted-foreground">Upload EPUB or PDF books with automatic processing</p>
          </div>
        </div>
      </div>

      {!file ? (
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {isDragActive ? 'Drop your book here' : 'Upload your book'}
          </h3>
          <p className="text-muted-foreground mb-4">
            Drag and drop your EPUB or PDF file, or click to browse
          </p>
          <div className="text-sm text-muted-foreground">
            <p>Supported formats: EPUB, PDF</p>
            <p>Maximum size: 50MB</p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {processing && (
            <div className="bg-muted/50 border border-border rounded-lg p-6">
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mr-3"></div>
                <span className="text-foreground">
                  {processingStatus || 'Processing book...'}
                </span>
              </div>
            </div>
          )}

          {extractedData && !processing && (
            <div className={`border rounded-lg p-4 ${
              extractedData.chapters && extractedData.chapters.length > 1
                ? 'bg-green-50 border-green-200'
                : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-center">
                <CheckCircle className={`h-5 w-5 mr-2 ${
                  extractedData.chapters && extractedData.chapters.length > 1
                    ? 'text-green-600'
                    : 'text-yellow-600'
                }`} />
                <div>
                  <h4 className={`text-sm font-medium ${
                    extractedData.chapters && extractedData.chapters.length > 1
                      ? 'text-green-800'
                      : 'text-yellow-800'
                  }`}>
                    {extractedData.chapters && extractedData.chapters.length > 1
                      ? '✅ EPUB processed successfully!'
                      : '⚠️ Basic processing completed'}
                  </h4>
                  <p className={`text-sm ${
                    extractedData.chapters && extractedData.chapters.length > 1
                      ? 'text-green-600'
                      : 'text-yellow-600'
                  }`}>
                    {extractedData.chapters && extractedData.chapters.length > 1
                      ? `Found ${extractedData.chapters.length} chapters${extractedData.coverImage ? ' and extracted cover image' : ''}`
                      : 'Full EPUB processing will happen on the server after upload'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {!processing && (
            <>
              <div className="bg-card border border-border rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">Book Metadata</h3>
                  {extractedData?.coverImage && (
                    <img 
                      src={extractedData.coverImage} 
                      alt="Book cover" 
                      className="w-16 h-20 object-cover rounded border"
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={metadata.title}
                      onChange={(e) => setMetadata(prev => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Author *
                    </label>
                    <input
                      type="text"
                      value={metadata.author}
                      onChange={(e) => setMetadata(prev => ({ ...prev, author: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      required
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Description
                    </label>
                    <textarea
                      value={metadata.description}
                      onChange={(e) => setMetadata(prev => ({ ...prev, description: e.target.value }))}
                      rows={3}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      ISBN
                    </label>
                    <input
                      type="text"
                      value={metadata.isbn || ''}
                      onChange={(e) => setMetadata(prev => ({ ...prev, isbn: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Publisher
                    </label>
                    <input
                      type="text"
                      value={metadata.publisher || ''}
                      onChange={(e) => setMetadata(prev => ({ ...prev, publisher: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">
                      Language
                    </label>
                    <select
                      value={metadata.language}
                      onChange={(e) => setMetadata(prev => ({ ...prev, language: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    >
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                      <option value="de">German</option>
                      <option value="it">Italian</option>
                    </select>
                  </div>
                </div>
                {extractedData?.chapters && extractedData.chapters.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-border">
                    <h4 className="text-sm font-medium text-foreground mb-2">
                      Chapters ({extractedData.chapters.length})
                    </h4>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                      {extractedData.chapters.slice(0, 5).map((chapter, index) => (
                        <div key={index} className="text-sm text-muted-foreground">
                          {index + 1}. {chapter.title} ({chapter.readingTime} min read)
                        </div>
                      ))}
                      {extractedData.chapters.length > 5 && (
                        <div className="text-sm text-muted-foreground italic">
                          ... and {extractedData.chapters.length - 5} more chapters
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between">
                <button
                  onClick={() => setFile(null)}
                  className="px-6 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
                >
                  Choose Different File
                </button>
                <button
                  onClick={handleUpload}
                  disabled={uploading || !metadata.title || !metadata.author}
                  className="flex items-center px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {uploading ? 'Uploading...' : 'Publish Book'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}