'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api';

interface User {
  id: string;
  email: string;
  username: string;
  role: string;
  tier: string;
  avatar?: string;
  createdAt: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();

  // Check if user is authenticated on mount
  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') {
      setIsLoading(false);
      return;
    }
    
    // Just check if token exists, don't make API call
    const token = localStorage.getItem('accessToken');
    if (token && token !== 'undefined' && token !== 'null') {
      // Token exists, assume user is logged in
      // We'll fetch user data when needed
      setUser({ id: 'temp', email: 'temp', username: 'temp', role: 'USER', tier: 'FREE', createdAt: '' });
    } else {
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const response = await apiClient.login({ email, password });
      setUser(response.user);
      setIsLoading(false);
      return response;
    } catch (error) {
      throw error;
    }
  }, []);

  const register = useCallback(async (data: {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
  }) => {
    try {
      const response = await apiClient.register(data);
      setUser(response.user);
      return response;
    } catch (error) {
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      router.push('/');
    }
  }, [router]);

  const loginWithGoogle = useCallback(async () => {
    // Placeholder for Google OAuth
    throw new Error('Google OAuth not implemented yet');
  }, []);

  const loginWithGitHub = useCallback(async () => {
    // Placeholder for GitHub OAuth
    throw new Error('GitHub OAuth not implemented yet');
  }, []);

  // Role checking helpers
  const isAdmin = user?.role === 'ADMIN';
  const isEditor = user?.role === 'EDITOR' || isAdmin;
  const isModerator = user?.role === 'MODERATOR' || isEditor;
  const canUpload = isAdmin; // Only admins can upload for now

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isAdmin,
    isEditor,
    isModerator,
    canUpload,
    login,
    register,
    logout,
    loginWithGoogle,
    loginWithGitHub,
  };
}

export type AuthUser = User;