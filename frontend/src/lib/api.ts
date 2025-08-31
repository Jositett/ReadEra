// API client for ReadEra backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  // Token management
  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem('accessToken');
    if (token === 'undefined' || token === 'null') return null;
    return token;
  }

  getRefreshToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem('refreshToken');
  }

  setTokens(accessToken: string, refreshToken: string): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
  }

  clearTokens(): void {
    if (typeof window === 'undefined') return;
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
  }

  refreshTokens(): void {
    // Load tokens from localStorage on client side
    if (typeof window !== 'undefined') {
      const accessToken = localStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken');
      // Tokens are already in localStorage, no need to set them again
    }
  }

  // Generic request method
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const token = this.getToken();

    const headers: Record<string, string> = {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    };

    // Only set Content-Type for requests with a body
    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }

    const config: RequestInit = {
      headers,
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Authentication
  async login(credentials: { email: string; password: string }) {
    const response = await this.request<{
      success: boolean;
      data: {
        user: any;
        accessToken: string;
        refreshToken: string;
      };
      message: string;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    if (response.success && response.data) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
    }

    return response.data;
  }

  async register(userData: {
    email: string;
    username: string;
    password: string;
    confirmPassword: string;
  }) {
    const response = await this.request<{
      success: boolean;
      data: {
        user: any;
        accessToken: string;
        refreshToken: string;
      };
      message: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    if (response.success && response.data) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
    }

    return response.data;
  }

  async logout() {
    try {
      await this.request('/auth/logout', { method: 'POST' });
    } finally {
      this.clearTokens();
    }
  }

  async getCurrentUser() {
    try {
      const response = await this.request<{ success: boolean; data: { user: any }; message: string }>('/auth/me');
      return response.data?.user;
    } catch (error: any) {
      // If user not found, clear tokens
      if (error.message.includes('User not found') || error.message.includes('404')) {
        this.clearTokens();
      }
      throw error;
    }
  }

  // Content management
  async getContent() {
    const response = await this.request<{ success: boolean; content: any[] }>('/api/content');
    return response.content;
  }

  async getContentById(id: string) {
    const response = await this.request<{ success: boolean; content: any }>(`/api/content/id/${id}`);
    return response.content;
  }

  async getContentForReading(id: string) {
    const response = await this.request<{ success: boolean; content: any }>(`/api/content/read/${id}`);
    return response.content;
  }

  async getContentDetail(id: string) {
    const response = await this.request<{ success: boolean; content: any }>(`/api/content/detail/${id}`);
    return response.content;
  }

  async getContentBySlug(slug: string) {
    const response = await this.request<{ success: boolean; content: any }>(`/api/content/${slug}`);
    return response.content;
  }

  async searchContent(query: string) {
    const response = await this.request<{ success: boolean; results: any[] }>(`/api/search?q=${encodeURIComponent(query)}`);
    return response.results;
  }

  // User management
  async updateProfile(data: { email?: string; username?: string }) {
    const response = await this.request<{ success: boolean; user: any }>('/api/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.user;
  }

  async getUserStats() {
    const response = await this.request<{ success: boolean; stats: any }>('/api/users/me/stats');
    return response.stats;
  }

  // File uploads
  async uploadContent(data: {
    file: File;
    title: string;
    description: string;
    contentType: string;
    metadata?: any;
    chapters?: any[];
  }) {
    const formData = new FormData();
    formData.append('file', data.file);
    formData.append('title', data.title);
    formData.append('description', data.description);
    formData.append('contentType', data.contentType);
    if (data.metadata) {
      formData.append('metadata', JSON.stringify(data.metadata));
    }
    if (data.chapters) {
      formData.append('chapters', JSON.stringify(data.chapters));
    }

    const token = this.getToken();
    
    try {
      const response = await fetch(`${this.baseURL}/api/upload/content`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Upload was cancelled or timed out');
      }
      throw error;
    }
  }

  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);

    const token = this.getToken();
    
    try {
      const response = await fetch(`${this.baseURL}/api/upload/avatar`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Upload was cancelled or timed out');
      }
      throw error;
    }
  }

  async uploadCover(file: File) {
    const formData = new FormData();
    formData.append('cover', file);

    const token = this.getToken();
    
    try {
      const response = await fetch(`${this.baseURL}/api/upload/cover`, {
        method: 'POST',
        headers: {
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error: any) {
      if (error.name === 'AbortError') {
        throw new Error('Upload was cancelled or timed out');
      }
      throw error;
    }
  }

  // Reading Progress
  async getReadingProgress(contentId: string) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/progress/${contentId}`);
    return response.data;
  }

  async updateReadingProgress(contentId: string, data: { progress: number; position?: string; timeSpent?: number }) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/progress/${contentId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  // Highlights
  async getHighlights(contentId: string) {
    const response = await this.request<{ success: boolean; data: any[] }>(`/api/highlights/${contentId}`);
    return response.data;
  }

  async createHighlight(data: { contentId: string; text: string; color?: string; position: any; note?: string }) {
    const response = await this.request<{ success: boolean; data: any }>('/api/highlights', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async deleteHighlight(highlightId: string) {
    const response = await this.request<{ success: boolean }>(`/api/highlights/${highlightId}`, {
      method: 'DELETE',
    });
    return response.success;
  }

  // Generic HTTP methods
  async get(endpoint: string) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete(endpoint: string) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  async patch(endpoint: string, data?: any) {
    return this.request(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // Chapter management
  async getChaptersByContent(contentId: string) {
    const response = await this.request<{ success: boolean; data: any[] }>(`/api/chapters/content/${contentId}`);
    console.log('[DEBUG] Chapters response:', response);
    return response.data;
  }

  async getChapter(chapterId: string) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/chapters/${chapterId}`);
    return response.data;
  }

  async updateChapter(chapterId: string, data: { title?: string; body?: string; metadata?: any }) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/chapters/${chapterId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async createChapter(contentId: string, data: { title: string; body: string; order?: number }) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/chapters/content/${contentId}`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async deleteChapter(chapterId: string) {
    const response = await this.request<{ success: boolean }>(`/api/chapters/${chapterId}`, {
      method: 'DELETE',
    });
    return response.success;
  }

  async reorderChapters(contentId: string, chapterIds: string[]) {
    const response = await this.request<{ success: boolean }>(`/api/chapters/content/${contentId}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ chapterIds }),
    });
    return response.success;
  }

  // OAuth and Password Management
  async oauthLogin(data: { email: string; name?: string; image?: string; provider: string }) {
    const response = await this.request<{
      success: boolean;
      data: {
        user: any;
        accessToken: string;
        refreshToken: string;
      };
      message: string;
    }>('/auth/oauth', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (response.success && response.data) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
      return {
        success: response.success,
        user: response.data.user,
        accessToken: response.data.accessToken,
        refreshToken: response.data.refreshToken
      };
    }
    
    return response;
  }

  async changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    const response = await this.request<{ success: boolean }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.success;
  }

  async refreshAuthToken() {
    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }
    
    const response = await this.request<{
      success: boolean;
      data: {
        accessToken: string;
      };
      message: string;
    }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    
    if (response.success && response.data) {
      this.setTokens(response.data.accessToken, refreshToken);
      return {
        success: response.success,
        accessToken: response.data.accessToken,
        refreshToken: refreshToken
      };
    }
    
    return response;
  }

  // Utility methods
  async healthCheck() {
    const response = await this.request<{ success: boolean; status: string }>('/health');
    return response;
  }

  async search(params: { q: string; type?: string; tier?: string; author?: string }) {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    const response = await this.request<{ success: boolean; results: any[] }>(`/api/search?${query}`);
    return response.results;
  }

  // Batch chapter operations
  async batchUpdateChapters(contentId: string, chapters: any[]) {
    const response = await this.request<{ success: boolean; data: any[] }>(`/api/content/${contentId}/chapters/batch`, {
      method: 'PUT',
      body: JSON.stringify({ chapters }),
    });
    return response.data;
  }

  // Version management
  async createVersion(contentId: string, description?: string) {
    const response = await this.request<{ success: boolean; version: any }>(`/api/content/${contentId}/versions`, {
      method: 'POST',
      body: JSON.stringify({ description }),
    });
    return response.version;
  }

  async getVersions(contentId: string) {
    const response = await this.request<{ success: boolean; versions: any[] }>(`/api/content/${contentId}/versions`);
    return response.versions;
  }

  // Content CRUD operations
  async createContent(data: {
    title: string;
    description?: string;
    content: string;
    contentType: 'BOOK' | 'ARTICLE' | 'NEWSLETTER';
    tier?: 'FREE' | 'PREMIUM' | 'PRO';
    status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    coverImage?: string;
    metadata?: any;
  }) {
    const response = await this.request<{ success: boolean; content: any }>('/api/content', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.content;
  }

  async updateContent(id: string, data: any) {
    const response = await this.request<{ success: boolean; data: any }>(`/api/content/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async deleteContent(slug: string) {
    const response = await this.request<{ success: boolean }>(`/api/content/slug/${slug}`, {
      method: 'DELETE',
    });
    return response.success;
  }
}

export const apiClient = new ApiClient(API_BASE_URL);

// TypeScript Interfaces
export interface AuthResponse {
  user: {
    id: string;
    email: string;
    username: string;
    role: string;
    tier: string;
    avatar?: string;
    createdAt: string;
  };
  accessToken: string;
  refreshToken: string;
}

export interface ContentItem {
  id: string;
  title: string;
  slug: string;
  description?: string;
  contentType: string;
  status: string;
  tier: string;
  authorId: string;
  fileUrl?: string;
  coverImage?: string;
  viewCount: number;
  estimatedTime: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReadingProgress {
  id: string;
  userId: string;
  contentId: string;
  progress: number;
  position?: string;
  timeSpent: number;
  updatedAt: string;
}

export interface Highlight {
  id: string;
  userId: string;
  contentId: string;
  text: string;
  color: string;
  position: Record<string, unknown>;
  note?: string;
  createdAt: string;
}

export interface Chapter {
  id: string;
  contentId: string;
  title: string;
  slug: string;
  body: string;
  order: number;
  metadata: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}