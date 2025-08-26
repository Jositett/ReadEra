'use client';

import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && (!user || user.role !== 'ADMIN')) {
      router.push('/dashboard');
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 bg-secondary border-r border-border">
          <div className="p-6">
            <h2 className="text-xl font-bold text-foreground">Admin Panel</h2>
          </div>
          <nav className="mt-6">
            <Link href="/admin/dashboard" className="block px-6 py-3 text-foreground hover:bg-muted">
              Dashboard
            </Link>
            <Link href="/admin/users" className="block px-6 py-3 text-foreground hover:bg-muted">
              Users
            </Link>
            <Link href="/admin/content" className="block px-6 py-3 text-foreground hover:bg-muted">
              Content
            </Link>
            <Link href="/admin/analytics" className="block px-6 py-3 text-foreground hover:bg-muted">
              Analytics
            </Link>
          </nav>
        </div>

        {/* Main Content */}
        <div className="flex-1 p-8">
          {children}
        </div>
      </div>
    </div>
  );
}