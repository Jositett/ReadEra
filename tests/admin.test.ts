import { FastifyInstance } from 'fastify';
import { createTestApp } from './setup';

describe('Admin API', () => {
  let app: FastifyInstance;
  let adminToken: string;
  let userToken: string;
  let userId: string;
  let contentId: string;

  beforeAll(async () => {
    app = await createTestApp();

    // Create admin user
    const adminResponse = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: {
        username: 'admin',
        email: 'admin@test.com',
        password: 'MyStr0ng!Pass',
        confirmPassword: 'MyStr0ng!Pass'
      }
    });
    const adminUser = JSON.parse(adminResponse.body);
    
    // Update user to admin role
    await app.prisma.user.update({
      where: { id: adminUser.data.user.id },
      data: { role: 'ADMIN' }
    });

    const adminLoginResponse = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'admin@test.com',
        password: 'MyStr0ng!Pass'
      }
    });
    adminToken = JSON.parse(adminLoginResponse.body).data.accessToken;

    // Create regular user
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
    const user = JSON.parse(userResponse.body);
    userId = user.data.user.id;

    const userLoginResponse = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: {
        email: 'user@test.com',
        password: 'MyStr0ng!Pass'
      }
    });
    userToken = JSON.parse(userLoginResponse.body).data.accessToken;

    // Create test content
    const contentResponse = await app.inject({
      method: 'POST',
      url: '/api/content',
      headers: { authorization: `Bearer ${userToken}` },
      payload: {
        title: 'Test Content',
        description: 'Test description',
        content: 'Test content',
        contentType: 'ARTICLE'
      }
    });
    contentId = JSON.parse(contentResponse.body).content.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/admin/stats', () => {
    it('should get admin stats', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats',
        headers: { authorization: `Bearer ${adminToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('totalUsers');
      expect(result.data).toHaveProperty('totalContent');
      expect(result.data).toHaveProperty('totalHighlights');
      expect(result.data).toHaveProperty('activeUsers');
      expect(result.data).toHaveProperty('recentUsers');
      expect(result.data).toHaveProperty('recentContent');
    });

    it('should require admin role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats',
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(403);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/stats'
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/admin/users', () => {
    it('should get all users with stats', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { authorization: `Bearer ${adminToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0]).toHaveProperty('username');
      expect(result.data[0]).toHaveProperty('email');
      expect(result.data[0]).toHaveProperty('role');
      expect(result.data[0]).toHaveProperty('_count');
    });

    it('should require admin role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/users',
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('PATCH /api/admin/users/:userId', () => {
    it('should update user role', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/admin/users/${userId}`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          role: 'EDITOR'
        }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data.role).toBe('EDITOR');
    });

    it('should require admin role', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/admin/users/${userId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          role: 'ADMIN'
        }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('GET /api/admin/content', () => {
    it('should get all content with stats', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/content',
        headers: { authorization: `Bearer ${adminToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0]).toHaveProperty('title');
      expect(result.data[0]).toHaveProperty('status');
      expect(result.data[0]).toHaveProperty('contentType');
      expect(result.data[0]).toHaveProperty('author');
    });

    it('should require admin role', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/admin/content',
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('PATCH /api/admin/content/:contentId', () => {
    it('should update content status', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/admin/content/${contentId}`,
        headers: { authorization: `Bearer ${adminToken}` },
        payload: {
          status: 'PUBLISHED'
        }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data.status).toBe('PUBLISHED');
    });

    it('should require admin role', async () => {
      const response = await app.inject({
        method: 'PATCH',
        url: `/api/admin/content/${contentId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          status: 'ARCHIVED'
        }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/admin/content/:contentId', () => {
    it('should delete content', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/admin/content/${contentId}`,
        headers: { authorization: `Bearer ${adminToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
    });

    it('should require admin role', async () => {
      // Create new content for this test
      const newContentResponse = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          title: 'Test Content 2',
          description: 'Test description',
          content: 'Test content',
          contentType: 'ARTICLE'
        }
      });
      const newContentId = JSON.parse(newContentResponse.body).content.id;

      const response = await app.inject({
        method: 'DELETE',
        url: `/api/admin/content/${newContentId}`,
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(403);
    });
  });
});