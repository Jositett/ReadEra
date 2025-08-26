'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api';

export default function ApiTestPage() {
  const [result, setResult] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const testConnection = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:4000/health');
      const data = await response.json();
      setResult(`✅ Backend connected: ${JSON.stringify(data, null, 2)}`);
    } catch (error) {
      setResult(`❌ Connection failed: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  const testAuth = async () => {
    setLoading(true);
    try {
      const response = await apiClient.register({
        email: `test${Date.now()}@example.com`,
        username: `testuser${Date.now()}`,
        password: 'TestPass123!',
        confirmPassword: 'TestPass123!'
      });
      setResult(`✅ Registration successful: ${JSON.stringify(response, null, 2)}`);
    } catch (error) {
      setResult(`❌ Registration failed: ${error}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">API Integration Test</h1>
        
        <div className="space-y-4 mb-8">
          <button
            onClick={testConnection}
            disabled={loading}
            className="bg-primary text-primary-foreground px-4 py-2 rounded mr-4"
          >
            Test Backend Connection
          </button>
          
          <button
            onClick={testAuth}
            disabled={loading}
            className="bg-secondary text-secondary-foreground px-4 py-2 rounded"
          >
            Test Registration
          </button>
        </div>

        {loading && <p>Loading...</p>}
        
        {result && (
          <div className="bg-secondary p-4 rounded">
            <pre className="whitespace-pre-wrap text-sm">{result}</pre>
          </div>
        )}
      </div>
    </div>
  );
}