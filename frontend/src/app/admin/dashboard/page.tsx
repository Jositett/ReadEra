'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/lib/auth';

interface AdminStats {
  totalUsers: number;
  totalContent: number;
  totalHighlights: number;
  activeUsers: number;
  recentUsers: Array<{
    id: string;
    username: string;
    email: string;
    role: string;
    createdAt: string;
  }>;
  recentContent: Array<{
    id: string;
    title: string;
    author: { username: string };
    status: string;
    createdAt: string;
  }>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();

  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await apiClient.get('/api/admin/stats') as { data: AdminStats };
        setStats(response.data);
      } catch (error) {
        console.error('Failed to load admin stats:', error);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading && user && user.role === 'ADMIN') {
      loadStats();
    }
  }, [user, authLoading]);

  if (authLoading || loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user || user.role !== 'ADMIN') {
    return <div className="p-8">Access denied. Admin role required.</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground mb-8">Admin Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Total Users</h3>
          <p className="text-2xl font-bold text-foreground">{stats?.totalUsers || 0}</p>
        </div>
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Total Content</h3>
          <p className="text-2xl font-bold text-foreground">{stats?.totalContent || 0}</p>
        </div>
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Total Highlights</h3>
          <p className="text-2xl font-bold text-foreground">{stats?.totalHighlights || 0}</p>
        </div>
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Active Users</h3>
          <p className="text-2xl font-bold text-foreground">{stats?.activeUsers || 0}</p>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h2 className="text-xl font-semibold text-foreground mb-4">Recent Users</h2>
          <div className="space-y-3">
            {stats?.recentUsers?.map((user) => (
              <div key={user.id} className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-foreground">{user.username}</p>
                  <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
                <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                  {user.role}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h2 className="text-xl font-semibold text-foreground mb-4">Recent Content</h2>
          <div className="space-y-3">
            {stats?.recentContent?.map((content) => (
              <div key={content.id} className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-foreground">{content.title}</p>
                  <p className="text-sm text-muted-foreground">by {content.author.username}</p>
                </div>
                <span className="text-xs bg-green-500/10 text-green-500 px-2 py-1 rounded">
                  {content.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}