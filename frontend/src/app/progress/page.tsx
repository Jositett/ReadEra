'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
import { apiClient } from '@/lib/api';

interface ProgressData {
  id: string;
  progress: number;
  timeSpent: number;
  updatedAt: string;
  content: {
    title: string;
    estimatedTime: number;
  };
}

export default function ProgressPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [progressData, setProgressData] = useState<ProgressData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login');
      return;
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    loadProgress();
  }, []);

  const loadProgress = async () => {
    try {
      const response = await apiClient.get('/api/progress') as { data?: { progress: ProgressData[] } };
      setProgressData(response.data?.progress || []);
    } catch (error) {
      console.error('Failed to load progress:', error);
      setProgressData([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Reading Progress</h1>
          <p className="text-muted-foreground mt-2">Track your reading journey across all content</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading progress...</p>
          </div>
        ) : progressData.length === 0 ? (
          <div className="text-center py-12">
            <svg className="w-16 h-16 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <h3 className="text-lg font-medium text-foreground mb-2">No progress data</h3>
            <p className="text-muted-foreground">Start reading content to track your progress</p>
          </div>
        ) : (
          <div className="space-y-6">
            {progressData.map((item) => (
              <div key={item.id} className="bg-secondary rounded-lg p-6 border border-border">
                <div className="flex items-start justify-between mb-4">
                  <h3 className="text-lg font-semibold text-foreground">{item.content.title}</h3>
                  <span className="text-sm text-muted-foreground">
                    {Math.round(item.progress)}% complete
                  </span>
                </div>
                
                <div className="mb-4">
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${item.progress}%` }}
                    ></div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Time spent: {Math.floor(item.timeSpent / 60)}m</span>
                  <span>Est. total: {item.content.estimatedTime}m</span>
                  <span>Last read: {new Date(item.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}