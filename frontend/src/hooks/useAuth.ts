'use client';

import { useSession, signIn, signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api';

interface UserProfile {
  id: string;
  email: string;
  username: string;
  role: string;
  tier: string;
  avatar?: string;
}

export function useAuth() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Set API client token when session changes
  useEffect(() => {
    if (session?.accessToken) {
      apiClient.setTokens(session.accessToken, session.refreshToken);
      // Fetch user profile with role information
      apiClient.getCurrentUser().then(setUserProfile).catch(console.error);
    } else {
      apiClient.clearTokens();
      setUserProfile(null);
    }
  }, [session]);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        throw new Error(result.error);
      }

      return result;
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
      
      // After successful registration, sign in the user
      if (response.accessToken) {
        await signIn('credentials', {
          email: data.email,
          password: data.password,
          redirect: false,
        });
      }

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
      await signOut({ redirect: false });
      router.push('/');
    }
  }, [router]);

  const loginWithGoogle = useCallback(async () => {
    await signIn('google', { callbackUrl: '/' });
  }, []);

  const loginWithGitHub = useCallback(async () => {
    await signIn('github', { callbackUrl: '/' });
  }, []);

  return {
    user: userProfile || session?.user,
    isLoading: status === 'loading',
    isAuthenticated: !!session,
    login,
    register,
    logout,
    loginWithGoogle,
    loginWithGitHub,
  };
}

export type AuthUser = UserProfile;