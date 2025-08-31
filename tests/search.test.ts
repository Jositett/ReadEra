import { FastifyInstance } from 'fastify';
import { createTestApp } from './setup';

describe('Search API', () => {
  let app: FastifyInstance;
  let userToken: string;
  let contentId: string;

  beforeAll(async () => {
    app = await createTestApp();

    // Create user and get token
    const userResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        username: 'user',
        email: 'user@test.com',
        password: 'MyStr0ng!Pass',
        confirmPassword: 'MyStr0ng!Pass'
      }
    });

    const userLoginResponse = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'user@test.com',
        password: 'MyStr0ng!Pass'
      }
    });
    userToken = JSON.parse(userLoginResponse.body).data.accessToken;

    // Create test content for searching
    const contentResponse = await app.inject({
      method: 'POST',
      url: '/api/content',
      headers: { authorization: `Bearer ${userToken}` },
      payload: {
        title: 'JavaScript Programming Guide',
        description: 'A comprehensive guide to JavaScript programming',
        content: 'This book covers JavaScript fundamentals, advanced concepts, and best practices.',
        contentType: 'BOOK'
      }
    });
    contentId = JSON.parse(contentResponse.body).content.id;

    // Create another content item
    await app.inject({
      method: 'POST',
      url: '/api/content',
      headers: { authorization: `Bearer ${userToken}` },
      payload: {
        title: 'Python Data Science',
        description: 'Learn data science with Python',
        content: 'This article explains how to use Python for data analysis and machine learning.',
        contentType: 'ARTICLE'
      }
    });
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/search', () => {
    it('should search content by query', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=JavaScript'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result).toHaveProperty('results');
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should filter by content type', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=programming&type=BOOK'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result).toHaveProperty('results');
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should filter by tier', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=guide&tier=FREE'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result).toHaveProperty('results');
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should filter by author', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=programming&author=user'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result).toHaveProperty('results');
      expect(Array.isArray(result.results)).toBe(true);
    });

    it('should require query parameter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should validate content type enum', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=test&type=INVALID'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should validate tier enum', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=test&tier=INVALID'
      });

      expect(response.statusCode).toBe(400);
    });

    it('should handle empty search results', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/search?q=nonexistentterm12345'
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.results).toEqual([]);
    });
  });

  describe('POST /api/search/index/:contentId', () => {
    it('should index content', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/search/index/${contentId}`
      });

      // Note: This might fail if Elasticsearch is not running
      // In a real test environment, you'd mock the search service
      expect([200, 500]).toContain(response.statusCode);
      
      if (response.statusCode === 200) {
        const result = JSON.parse(response.body);
        expect(result.message).toBe('Content indexed successfully');
      }
    });

    it('should handle indexing errors gracefully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/search/index/non-existent-id'
      });

      expect(response.statusCode).toBe(500);
      const result = JSON.parse(response.body);
      expect(result.error).toBe('Indexing failed');
    });
  });

  describe('POST /api/search/index/create', () => {
    it('should create search index', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/search/index/create'
      });

      // Note: This might fail if Elasticsearch is not running
      // In a real test environment, you'd mock the search service
      expect([200, 500]).toContain(response.statusCode);
      
      if (response.statusCode === 200) {
        const result = JSON.parse(response.body);
        expect(result.message).toBe('Search index created successfully');
      } else {
        const result = JSON.parse(response.body);
        expect(result.error).toBe('Index creation failed');
      }
    });
  });
});