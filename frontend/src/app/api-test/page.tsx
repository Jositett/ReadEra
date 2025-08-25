'use client';

import { useState, useEffect } from 'react';
import { apiClient } from '@/lib/api';

export default function ApiTestPage() {
  const [healthStatus, setHealthStatus] = useState<Record<string, unknown> | null>(null);
  const [contentData, setContentData] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(false);

  const testHealthCheck = async () => {
    setLoading(true);
    try {
      const result = await apiClient.healthCheck();
      setHealthStatus(result);
    } catch {
      setHealthStatus({ error: 'Failed to connect to backend' });
    } finally {
      setLoading(false);
    }
  };

  const testContentAPI = async () => {
    setLoading(true);
    try {
      const result = await apiClient.getContent();
      setContentData(result);
    } catch {
      setContentData({ error: 'Failed to fetch content' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    testHealthCheck();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-center mb-8">API Connection Test</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Backend Health Check</h2>
            <button
              onClick={testHealthCheck}
              disabled={loading}
              className="mb-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Health'}
            </button>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(healthStatus, null, 2)}
            </pre>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Content API Test</h2>
            <button
              onClick={testContentAPI}
              disabled={loading}
              className="mb-4 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Content API'}
            </button>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(contentData, null, 2)}
            </pre>
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-gray-600">
            Backend: <code className="bg-gray-200 px-2 py-1 rounded">http://localhost:4000</code>
          </p>
          <p className="text-gray-600 mt-2">
            Frontend: <code className="bg-gray-200 px-2 py-1 rounded">http://localhost:3000</code>
          </p>
        </div>
      </div>
    </div>
  );
}