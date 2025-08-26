const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiClient {
  private baseURL: string;
  private token: string | null = null;
  private refreshToken: string | null = null;
  private isRefreshing = false;
  private refreshPromise: Promise<string> | null = null;

  constructor() {
    this.baseURL = API_BASE_URL;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
      this.refreshToken = localStorage.getItem('refreshToken');
    }
  }

  setTokens(accessToken: string, refreshToken?: string) {
    this.token = accessToken;
    if (refreshToken) {
      this.refreshToken = refreshToken;
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
    }
  }

  setToken(token: string) {
    this.setTokens(token);
  }

  clearTokens() {
    this.token = null;
    this.refreshToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
    }
  }

  clearToken() {
    this.clearTokens();
  }

  refreshTokens() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
      this.refreshToken = localStorage.getItem('refreshToken');
    }
  }

  private async refreshAccessToken(): Promise<string> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = this.performTokenRefresh();

    try {
      const newToken = await this.refreshPromise;
      this.isRefreshing = false;
      this.refreshPromise = null;
      return newToken;
    } catch (error) {
      this.isRefreshing = false;
      this.refreshPromise = null;
      throw error;
    }
  }

  private async performTokenRefresh(): Promise<string> {
    const response = await fetch(`${this.baseURL}/api/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken: this.refreshToken }),
    });

    if (!response.ok) {
      this.clearTokens();
      throw new Error('Token refresh failed');
    }

    const data = await response.json();
    const newToken = data.data.accessToken;
    this.setTokens(newToken);
    return newToken;
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers: Record<string, string> = {};

    if (options.headers) {
      if (options.headers instanceof Headers) {
        options.headers.forEach((value, key) => {
          headers[key] = value;
        });
      } else if (Array.isArray(options.headers)) {
        options.headers.forEach(([key, value]) => {
          if (typeof key === 'string' && typeof value === 'string') {
            headers[key] = value;
          }
        });
      } else if (typeof options.headers === 'object') {
        Object.entries(options.headers).forEach(([key, value]) => {
          if (typeof key === 'string' && typeof value === 'string') {
            headers[key] = value;
          }
        });
      }
    }

    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const isFormDataBody = typeof FormData !== 'undefined' && options.body instanceof FormData;

    if (!isFormDataBody && !('Content-Type' in headers)) {
      headers['Content-Type'] = 'application/json';
    }

    let response = await fetch(url, {
      ...options,
      headers,
    });

    if (response.status === 401 && this.refreshToken && !endpoint.includes('/auth/')) {
      try {
        const newToken = await this.refreshAccessToken();
        headers.Authorization = `Bearer ${newToken}`;
        
        response = await fetch(url, {
          ...options,
          headers,
        });
      } catch {
        this.clearTokens();
      }
    }

    if (!response.ok) {
      let errorMessage = `API Error: ${response.status}`;
      try {
        const errorData = await response.json();
        if (errorData.message) {
          errorMessage = errorData.message;
        } else if (errorData.errors && Array.isArray(errorData.errors)) {
          errorMessage = errorData.errors.join(', ');
        }
      } catch {
        // If we can't parse the error response, use the default message
      }
      throw new Error(errorMessage);
    }

    return response.json();
  }

  async register(data: { email: string; username: string; password: string; confirmPassword: string }) {
    const response = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return response.data;
  }

  async login(data: { email: string; password: string }) {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (response.data.accessToken && response.data.refreshToken) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
    }
    
    return response.data;
  }

  async logout() {
    try {
      await this.request('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      this.clearTokens();
    }
  }

  async refreshAuthToken() {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }
    
    const response = await this.request('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: this.refreshToken }),
    });
    
    if (response.data.accessToken) {
      this.setTokens(response.data.accessToken);
    }
    
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.request('/api/auth/me');
    return response.data;
  }

  async oauthLogin(data: { email: string; name?: string; image?: string; provider: string }) {
    const response = await this.request('/api/auth/oauth', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    
    if (response.data.accessToken && response.data.refreshToken) {
      this.setTokens(response.data.accessToken, response.data.refreshToken);
    }
    
    return response.data;
  }

  async getContent() {
    return this.request('/api/content');
  }

  async getContentBySlug(slug: string) {
    return this.request(`/api/content/${slug}`);
  }

  async get(endpoint: string) {
    return this.request(endpoint, { method: 'GET' });
  }

  async post(endpoint: string, data?: Record<string, unknown>) {
    return this.request(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put(endpoint: string, data?: Record<string, unknown>) {
    return this.request(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete(endpoint: string) {
    return this.request(endpoint, { method: 'DELETE' });
  }

  async uploadContent(params: { file: File; title: string; description?: string; contentType: string }) {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('title', params.title);
    if (params.description) formData.append('description', params.description);
    formData.append('contentType', params.contentType);

    return this.request('/api/upload', {
      method: 'POST',
      body: formData,
    });
  }

  async healthCheck() {
    return this.request('/health');
  }

  async search(params: { q: string; type?: string; tier?: string; author?: string }) {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return this.request(`/api/search?${query}`);
  }

  async updateProfile(data: { username?: string; avatar?: string; preferences?: Record<string, unknown> }) {
    return this.request('/api/users/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async changePassword(data: { currentPassword: string; newPassword: string; confirmPassword: string }) {
    return this.request('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getReadingProgress(contentId: string) {
    return this.request(`/api/progress/${contentId}`);
  }

  async updateReadingProgress(contentId: string, data: { progress: number; position?: string; timeSpent?: number }) {
    return this.request(`/api/progress/${contentId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getHighlights(contentId: string) {
    return this.request(`/api/highlights?contentId=${contentId}`);
  }

  async createHighlight(data: { contentId: string; text: string; color?: string; position: Record<string, unknown>; note?: string }) {
    return this.request('/api/highlights', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteHighlight(highlightId: string) {
    return this.request(`/api/highlights/${highlightId}`, {
      method: 'DELETE',
    });
  }
}

export const apiClient = new ApiClient();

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