'use client';

import { useAuth } from '@/lib/auth';

export default function AdminTestPage() {
  const { user, isLoading } = useAuth();

  return (
    <div className="p-8">
      <h1>Admin Test Page</h1>
      <div>Loading: {isLoading.toString()}</div>
      <div>User: {user ? user.email : 'null'}</div>
      <div>Role: {user?.role || 'none'}</div>
      <div>Is Admin: {user?.role === 'ADMIN' ? 'YES' : 'NO'}</div>
    </div>
  );
}