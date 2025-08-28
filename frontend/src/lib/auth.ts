'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiClient } from './api';

interface User {
  id: string;
  email: string;
  username: string;
  role: string;
  tier: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isEditor: boolean;
  isModerator: boolean;
  canUpload: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { email: string; username: string; password: string; confirmPassword: string }) => Promise<any>;
  logout: () => void;
  setUser: (user: User) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithGitHub: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      const userData = localStorage.getItem('user');
      
      if (token && userData) {
        try {
          const parsedUser = JSON.parse(userData);
          apiClient.setTokens(token, localStorage.getItem('refreshToken') || '');
          setUserState(parsedUser);
        } catch {
          localStorage.clear();
          apiClient.clearTokens();
        }
      }
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    const response = await apiClient.login({ email, password });
    const { user: userData, accessToken } = response;
    
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    apiClient.setTokens(accessToken, response.refreshToken);
    setUserState(userData);
  };

  const logout = () => {
    localStorage.clear();
    apiClient.clearTokens();
    setUserState(null);
    window.location.href = '/';
  };

  const setUser = (userData: User) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUserState(userData);
  };

  const register = async (data: { email: string; username: string; password: string; confirmPassword: string }) => {
    const response = await apiClient.register(data);
    const { user: userData, accessToken } = response;
    
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('user', JSON.stringify(userData));
    apiClient.setTokens(accessToken, response.refreshToken);
    setUserState(userData);
    return response;
  };

  const loginWithGoogle = async () => {
    throw new Error('Google OAuth not implemented yet');
  };

  const loginWithGitHub = async () => {
    throw new Error('GitHub OAuth not implemented yet');
  };

  // Role checking helpers
  const isAuthenticated = !!user;
  const isAdmin = user?.role === 'ADMIN';
  const isEditor = user?.role === 'EDITOR' || isAdmin;
  const isModerator = user?.role === 'MODERATOR' || isEditor;
  const canUpload = isAdmin; // Only admins can upload for now

  return React.createElement(
    AuthContext.Provider,
    { 
      value: { 
        user, 
        isLoading, 
        isAuthenticated,
        isAdmin,
        isEditor,
        isModerator,
        canUpload,
        login, 
        register,
        logout, 
        setUser,
        loginWithGoogle,
        loginWithGitHub
      } 
    },
    children
  );
}