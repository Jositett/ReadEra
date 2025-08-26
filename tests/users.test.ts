import Fastify from 'fastify';
import { userRoutes } from '../src/routes/users';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('User Routes', () => {
  let app: any;
  let authToken: string;
  let adminToken: string;
  let userId: string;
  let adminId: string;

  beforeAll(async () => {
    app = Fastify();
    
    // Register JWT plugin first
    await app.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'test-secret-key'
    });
    
    // Add Prisma decorator
    app.decorate('prisma', prisma);
    
    // Register auth plugin
    await app.register(authPlugin);
    
    // Register user routes
    await app.register(userRoutes, { prefix: '/api/users' });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up data
    await cleanupDatabase();

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        username: 'testuser',
        passwordHash: 'hashedpassword',
        role: 'USER',
      },
    });
    userId = user.id;
    authToken = generateToken({ id: user.id, email: user.email, username: user.username });

    // Create admin user
    const admin = await prisma.user.create({
      data: {
        email: 'admin@example.com',
        username: 'admin',
        passwordHash: 'hashedpassword',
        role: 'ADMIN',
      },
    });
    adminId = admin.id;
    adminToken = generateToken({ id: admin.id, email: admin.email, username: admin.username, role: admin.role });
  });

  describe('GET /api/users/me', () => {
    it('should return current user profile', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user.email).toBe('test@example.com');
      expect(body.user.username).toBe('testuser');
      expect(body.user.passwordHash).toBeUndefined(); // Should not expose password
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('PUT /api/users/me', () => {
    it('should update user profile', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: '/api/users/me',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          username: 'updateduser',
          preferences: {
            theme: 'dark',
            fontSize: 16,
          },
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.user.username).toBe('updateduser');
      expect(body.user.preferences.theme).toBe('dark');
    });

    it('should validate username uniqueness', async () => {
      // Create another user
      await prisma.user.create({
        data: {
          email: 'other@example.com',
          username: 'existinguser',
          passwordHash: 'hashedpassword',
        },
      });

      const response = await app.inject({
        method: 'PUT',
        url: '/api/users/me',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          username: 'existinguser', // Try to use existing username
        },
      });

      expect(response.statusCode).toBe(409);
    });
  });

  describe('GET /api/users/stats', () => {
    beforeEach(async () => {
      // Create content and progress for stats
      const content = await prisma.content.create({
        data: {
          title: 'Test Article',
          slug: 'test-article',
          content: 'Test content',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
        },
      });

      await prisma.readingProgress.create({
        data: {
          userId,
          contentId: content.id,
          progress: 100.0,
          timeSpent: 1200,
        },
      });

      await prisma.highlight.create({
        data: {
          userId,
          contentId: content.id,
          text: 'Highlighted text',
          color: 'yellow',
          position: { start: 0, end: 16 },
        },
      });
    });

    it('should return user statistics', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/users/me/stats',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.stats.totalReadingTime).toBe(1200);
      expect(body.stats.completedContent).toBe(1);
      expect(body.stats.totalHighlights).toBe(1);
      expect(body.stats.contentCreated).toBe(1);
    });
  });

  describe('Admin Routes', () => {
    describe('GET /api/users', () => {
      it('should return all users for admin', async () => {
        const response = await app.inject({
          method: 'GET',
          url: '/api/users',
          headers: {
            authorization: `Bearer ${adminToken}`,
          },
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.users).toHaveLength(2); // admin + regular user
      });

      it('should deny access to non-admin users', async () => {
        const response = await app.inject({
          method: 'GET',
          url: '/api/users',
          headers: {
            authorization: `Bearer ${authToken}`,
          },
        });

        expect(response.statusCode).toBe(403);
      });
    });

    describe('PUT /api/users/:userId/role', () => {
      it('should update user role for admin', async () => {
        const response = await app.inject({
          method: 'PUT',
          url: `/api/users/${userId}/role`,
          headers: {
            authorization: `Bearer ${adminToken}`,
          },
          payload: {
            role: 'MODERATOR',
          },
        });

        expect(response.statusCode).toBe(200);
        const body = JSON.parse(response.body);
        expect(body.user.role).toBe('MODERATOR');
      });

      it('should deny access to non-admin users', async () => {
        const response = await app.inject({
          method: 'PUT',
          url: `/api/users/${userId}/role`,
          headers: {
            authorization: `Bearer ${authToken}`,
          },
          payload: {
            role: 'ADMIN',
          },
        });

        expect(response.statusCode).toBe(403);
      });
    });
  });
});