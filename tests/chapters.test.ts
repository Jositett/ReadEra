import { FastifyInstance } from 'fastify';
import { createTestApp } from './setup';

describe('Chapters API', () => {
  let app: FastifyInstance;
  let adminToken: string;
  let userToken: string;
  let contentId: string;
  let chapterId: string;

  beforeAll(async () => {
    app = await createTestApp();

    // Create admin user and get token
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

    // Create regular user and get token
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
        title: 'Test Book',
        description: 'Test description',
        content: 'Test content',
        contentType: 'BOOK'
      }
    });
    contentId = JSON.parse(contentResponse.body).content.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/chapters/content/:contentId', () => {
    it('should create a new chapter', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/chapters/content/${contentId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          title: 'Chapter 1',
          body: 'Chapter content here',
          order: 1
        }
      });

      expect(response.statusCode).toBe(201);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data.title).toBe('Chapter 1');
      expect(result.data.body).toBe('Chapter content here');
      expect(result.data.order).toBe(1);
      chapterId = result.data.id;
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/chapters/content/${contentId}`,
        payload: {
          title: 'Chapter 2',
          body: 'Chapter content'
        }
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/chapters/content/${contentId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          body: 'Chapter content'
        }
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/chapters/content/:contentId', () => {
    it('should get chapters for content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/content/${contentId}`,
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/content/${contentId}`
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/chapters/:id', () => {
    it('should get single chapter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/${chapterId}`,
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data.id).toBe(chapterId);
    });

    it('should return 404 for non-existent chapter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/chapters/non-existent-id',
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(404);
    });
  });

  describe('PUT /api/chapters/:id', () => {
    it('should update chapter', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/chapters/${chapterId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          title: 'Updated Chapter 1',
          body: 'Updated content'
        }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
      expect(result.data.title).toBe('Updated Chapter 1');
    });

    it('should prevent unauthorized updates', async () => {
      // Create another user
      const otherUserResponse = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          username: 'other',
          email: 'other@test.com',
          password: 'MyStr0ng!Pass',
          confirmPassword: 'MyStr0ng!Pass'
        }
      });

      const otherLoginResponse = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'other@test.com',
          password: 'MyStr0ng!Pass'
        }
      });
      const otherToken = JSON.parse(otherLoginResponse.body).data.accessToken;

      const response = await app.inject({
        method: 'PUT',
        url: `/api/chapters/${chapterId}`,
        headers: { authorization: `Bearer ${otherToken}` },
        payload: {
          title: 'Unauthorized Update'
        }
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('PUT /api/chapters/content/:contentId/reorder', () => {
    it('should reorder chapters', async () => {
      // Create another chapter first
      const chapter2Response = await app.inject({
        method: 'POST',
        url: `/api/chapters/content/${contentId}`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          title: 'Chapter 2',
          body: 'Second chapter content',
          order: 2
        }
      });
      const chapter2Id = JSON.parse(chapter2Response.body).data.id;

      const response = await app.inject({
        method: 'PUT',
        url: `/api/chapters/content/${contentId}/reorder`,
        headers: { authorization: `Bearer ${userToken}` },
        payload: {
          chapterIds: [chapter2Id, chapterId]
        }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
    });
  });

  describe('DELETE /api/chapters/:id', () => {
    it('should delete chapter', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/chapters/${chapterId}`,
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(200);
      const result = JSON.parse(response.body);
      expect(result.success).toBe(true);
    });

    it('should return 404 for already deleted chapter', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/chapters/${chapterId}`,
        headers: { authorization: `Bearer ${userToken}` }
      });

      expect(response.statusCode).toBe(404);
    });
  });
});