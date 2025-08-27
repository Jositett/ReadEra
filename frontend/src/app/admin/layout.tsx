'use client';

import { useAuth } from '@/lib/auth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'ADMIN') {
    router.push('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-semibold text-foreground">Admin Panel</h1>
              <span className="text-sm text-muted-foreground">Content Management</span>
            </div>
            <nav className="flex space-x-4">
              <a href="/admin/content" className="text-sm text-muted-foreground hover:text-foreground">
                Manage Content
              </a>
              <a href="/admin/users" className="text-sm text-muted-foreground hover:text-foreground">
                Manage Users
              </a>
            </nav>
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}