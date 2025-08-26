'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/lib/api';

interface UserStats {
  totalReadingTime: number;
  completedContent: number;
  totalHighlights: number;
  contentCreated: number;
}

interface DashboardData {
  overview: {
    contentCreated: number;
    contentRead: number;
    contentCompleted: number;
    totalReadingTime: number;
    highlightsCreated: number;
    completionRate: number;
  };
  recentActivity: {
    content: Array<{
      id: string;
      title: string;
      status: string;
      createdAt: string;
      updatedAt: string;
      _count: {
        progress: number;
        highlights: number;
      };
    }>;
  };
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        // Fetch user statistics from the API
        const response = await apiClient.get('/api/users/me/stats');
        const dashboardData: DashboardData = response.data;

        // Transform the data to match the expected UserStats interface
        setStats({
          totalReadingTime: dashboardData.overview.totalReadingTime,
          completedContent: dashboardData.overview.contentCompleted,
          totalHighlights: dashboardData.overview.highlightsCreated,
          contentCreated: dashboardData.overview.contentCreated,
        });
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        // Set default values if API fails
        setStats({
          totalReadingTime: 0,
          completedContent: 0,
          totalHighlights: 0,
          contentCreated: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadDashboardData();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Welcome back!</h1>
            <p className="text-muted-foreground mt-2">Here's your reading progress</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div className="bg-secondary rounded-lg p-6 border border-border">
              <div className="flex items-center">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <svg className="w-6 h-6 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Reading Time</p>
                  <p className="text-2xl font-bold text-foreground">{Math.floor((stats?.totalReadingTime || 0) / 60)}h</p>
                </div>
              </div>
            </div>

            <div className="bg-secondary rounded-lg p-6 border border-border">
              <div className="flex items-center">
                <div className="p-2 bg-green-500/10 rounded-lg">
                  <svg className="w-6 h-6 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Completed</p>
                  <p className="text-2xl font-bold text-foreground">{stats?.completedContent || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-secondary rounded-lg p-6 border border-border">
              <div className="flex items-center">
                <div className="p-2 bg-yellow-500/10 rounded-lg">
                  <svg className="w-6 h-6 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Highlights</p>
                  <p className="text-2xl font-bold text-foreground">{stats?.totalHighlights || 0}</p>
                </div>
              </div>
            </div>

            <div className="bg-secondary rounded-lg p-6 border border-border">
              <div className="flex items-center">
                <div className="p-2 bg-purple-500/10 rounded-lg">
                  <svg className="w-6 h-6 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-muted-foreground">Created</p>
                  <p className="text-2xl font-bold text-foreground">{stats?.contentCreated || 0}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-secondary rounded-lg p-6 border border-border">
              <h2 className="text-xl font-semibold text-foreground mb-4">Quick Actions</h2>
              <div className="space-y-3">
                <button
                  onClick={() => router.push('/upload')}
                  className="w-full text-left p-3 rounded-md hover:bg-muted transition-colors flex items-center"
                >
                  <svg className="w-5 h-5 text-primary mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  <span className="text-foreground">Upload new content</span>
                </button>
                <button
                  onClick={() => router.push('/library')}
                  className="w-full text-left p-3 rounded-md hover:bg-muted transition-colors flex items-center"
                >
                  <svg className="w-5 h-5 text-primary mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  <span className="text-foreground">Browse library</span>
                </button>
                <button
                  onClick={() => router.push('/highlights')}
                  className="w-full text-left p-3 rounded-md hover:bg-muted transition-colors flex items-center"
                >
                  <svg className="w-5 h-5 text-primary mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span className="text-foreground">View highlights</span>
                </button>
              </div>
            </div>

            <div className="bg-secondary rounded-lg p-6 border border-border">
              <h2 className="text-xl font-semibold text-foreground mb-4">Recent Activity</h2>
              <div className="text-center py-8">
                <svg className="w-12 h-12 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <p className="text-muted-foreground">No recent activity</p>
                <p className="text-sm text-muted-foreground mt-1">Start reading to see your activity here</p>
              </div>
            </div>
          </div>
        </div>
    </div>
  );
}