'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { Lock, Shield } from 'lucide-react';

export default function UploadPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, canUpload } = useAuth();

  useEffect(() => {
    if (!authLoading) {
      if (!user) {
        router.push('/login');
        return;
      }
      if (canUpload) {
        router.push('/admin/upload');
        return;
      }
    }
  }, [user, authLoading, canUpload, router]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center">
          <div className="bg-muted/50 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-6">
            <Lock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-4">Upload Restricted</h1>
          <p className="text-muted-foreground mb-8">
            Content uploads are currently restricted to administrators only. This helps us maintain 
            quality and ensure all content meets our community standards.
          </p>
          
          <div className="bg-card border border-border rounded-lg p-6 mb-8">
            <div className="flex items-center mb-4">
              <Shield className="h-5 w-5 text-primary mr-2" />
              <h3 className="font-semibold text-foreground">Why is this restricted?</h3>
            </div>
            <ul className="text-sm text-muted-foreground space-y-2 text-left">
              <li>• Quality control and content moderation</li>
              <li>• Ensuring proper metadata and formatting</li>
              <li>• Preventing spam and inappropriate content</li>
              <li>• Maintaining a curated reading experience</li>
            </ul>
          </div>

          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Want to contribute content? Contact our team to learn about becoming a content contributor.
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={() => router.push('/library')}
                className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors"
              >
                Browse Library
              </button>
              <button
                onClick={() => router.push('/dashboard')}
                className="px-6 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

