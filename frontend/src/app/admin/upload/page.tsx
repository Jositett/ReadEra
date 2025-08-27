'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { BookOpen, FileText, Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth';

export default function AdminUploadPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return <div className="p-8">Access denied. Admin role required.</div>;
  }

  const contentTypes = [
    {
      type: 'book',
      title: 'Upload Book',
      description: 'Upload EPUB or PDF books with automatic metadata extraction',
      icon: BookOpen,
      formats: 'EPUB, PDF',
      features: ['Automatic metadata extraction', 'Cover image detection', 'Table of contents parsing', 'Chapter preview'],
    },
    {
      type: 'article',
      title: 'Create Article',
      description: 'Write or upload articles with rich text editing',
      icon: FileText,
      formats: 'Rich Text, Markdown',
      features: ['Rich text editor', 'Image embedding', 'SEO optimization', 'Live preview'],
    },
    {
      type: 'newsletter',
      title: 'Create Newsletter',
      description: 'Design newsletters with email-optimized templates',
      icon: Mail,
      formats: 'Email Template',
      features: ['Email templates', 'Subscriber targeting', 'Mobile optimization', 'Analytics tracking'],
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground">Upload Content</h1>
        <p className="text-muted-foreground mt-2">
          Choose the type of content you want to upload or create
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {contentTypes.map((content) => {
          const Icon = content.icon;
          return (
            <div
              key={content.type}
              className="bg-card border border-border rounded-lg p-6 hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => router.push(`/admin/upload/${content.type}`)}
            >
              <div className="flex items-center mb-4">
                <div className="bg-primary/10 p-3 rounded-lg">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <div className="ml-4">
                  <h3 className="text-lg font-semibold text-foreground">{content.title}</h3>
                  <p className="text-sm text-muted-foreground">{content.formats}</p>
                </div>
              </div>

              <p className="text-muted-foreground mb-4">{content.description}</p>

              <div className="space-y-2">
                <h4 className="text-sm font-medium text-foreground">Features:</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {content.features.map((feature, index) => (
                    <li key={index} className="flex items-center">
                      <div className="w-1.5 h-1.5 bg-primary rounded-full mr-2"></div>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <button className="w-full mt-6 bg-primary text-primary-foreground px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors">
                Get Started
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-8 bg-muted/50 border border-border rounded-lg p-6">
        <h3 className="text-lg font-semibold text-foreground mb-2">Content Guidelines</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
          <div>
            <h4 className="font-medium text-foreground mb-2">File Requirements:</h4>
            <ul className="space-y-1">
              <li>• Maximum file size: 50MB</li>
              <li>• Supported formats: EPUB, PDF, Markdown, Text</li>
              <li>• High-quality content only</li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium text-foreground mb-2">Content Standards:</h4>
            <ul className="space-y-1">
              <li>• Original or properly licensed content</li>
              <li>• Complete metadata required</li>
              <li>• Professional quality expected</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}