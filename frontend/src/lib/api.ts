const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  constructor() {
    this.baseURL = API_BASE_URL;
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
    }
  }

  refreshToken() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('accessToken');
    }
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const headers: Record<string, string> = {};

    // Handle different header types from options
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

    // Only set JSON Content-Type when not sending FormData and when not already provided
    if (!isFormDataBody && !('Content-Type' in headers)) {
      headers['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      ...options,
      headers,
    });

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

  // Auth endpoints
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
    return response.data;
  }

  // Content endpoints
  async getContent() {
    return this.request('/api/content');
  }

  async getContentBySlug(slug: string) {
    return this.request(`/api/content/${slug}`);
  }

  // Generic HTTP methods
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

  // Upload endpoint (multipart/form-data)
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

  // Health check
  async healthCheck() {
    return this.request('/health');
  }

  // Search endpoint
  async search(params: { q: string; type?: string; tier?: string; author?: string }) {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return this.request(`/api/search?${query}`);
  }
}

export const apiClient = new ApiClient();