'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

interface AnalyticsData {
  userGrowth: Array<{ date: string; users: number }>;
  contentStats: {
    totalViews: number;
    averageReadTime: number;
    popularContent: Array<{
      title: string;
      views: number;
      author: string;
    }>;
  };
  systemHealth: {
    uptime: string;
    responseTime: number;
    errorRate: number;
  };
}

export default function AdminAnalytics() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        // Mock data for now - replace with actual API call
        setAnalytics({
          userGrowth: [
            { date: '2024-01-01', users: 100 },
            { date: '2024-01-02', users: 120 },
            { date: '2024-01-03', users: 150 },
          ],
          contentStats: {
            totalViews: 5420,
            averageReadTime: 12.5,
            popularContent: [
              { title: 'Getting Started with ReadEra', views: 1200, author: 'admin' },
              { title: 'Advanced Reading Techniques', views: 800, author: 'editor' },
            ],
          },
          systemHealth: {
            uptime: '99.9%',
            responseTime: 120,
            errorRate: 0.1,
          },
        });
      } catch (error) {
        console.error('Failed to load analytics:', error);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  if (loading) {
    return <div className="text-center">Loading analytics...</div>;
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-foreground mb-8">Analytics</h1>

      {/* System Health */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">System Uptime</h3>
          <p className="text-2xl font-bold text-green-500">{analytics?.systemHealth.uptime}</p>
        </div>
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Avg Response Time</h3>
          <p className="text-2xl font-bold text-foreground">{analytics?.systemHealth.responseTime}ms</p>
        </div>
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h3 className="text-sm font-medium text-muted-foreground">Error Rate</h3>
          <p className="text-2xl font-bold text-yellow-500">{analytics?.systemHealth.errorRate}%</p>
        </div>
      </div>

      {/* Content Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h2 className="text-xl font-semibold text-foreground mb-4">Content Performance</h2>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Views</p>
              <p className="text-2xl font-bold text-foreground">{analytics?.contentStats.totalViews}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Average Read Time</p>
              <p className="text-2xl font-bold text-foreground">{analytics?.contentStats.averageReadTime} min</p>
            </div>
          </div>
        </div>

        <div className="bg-secondary rounded-lg p-6 border border-border">
          <h2 className="text-xl font-semibold text-foreground mb-4">Popular Content</h2>
          <div className="space-y-3">
            {analytics?.contentStats.popularContent.map((content, index) => (
              <div key={index} className="flex justify-between items-center">
                <div>
                  <p className="font-medium text-foreground">{content.title}</p>
                  <p className="text-sm text-muted-foreground">by {content.author}</p>
                </div>
                <span className="text-sm font-medium text-primary">{content.views} views</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}