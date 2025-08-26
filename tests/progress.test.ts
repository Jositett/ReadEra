import Fastify from 'fastify';
import { progressRoutes } from '../src/routes/progress';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase, createTestUser } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Progress Routes', () => {
  let app: any;
  let authToken: string;
  let userId: string;
  let contentId: string;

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
    
    // Register progress routes
    await app.register(progressRoutes, { prefix: '/api/progress' });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up data
    await cleanupDatabase();

    // Create unique test user
    const user = await createTestUser();
    userId = user.id;
    authToken = generateToken({ id: user.id, email: user.email, username: user.username });

    // Create test content with unique slug
    const timestamp = Date.now();
    const content = await prisma.content.create({
      data: {
        title: 'Test Article',
        slug: `test-article-${timestamp}`,
        content: 'Test content',
        contentType: 'ARTICLE',
        status: 'PUBLISHED',
        authorId: userId,
      },
    });
    contentId = content.id;
  });

  describe('POST /api/progress/:contentId', () => {
    it('should update reading progress', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/progress/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          progress: 50.5,
          position: 'chapter-2',
          timeSpent: 300,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.progress.progress).toBe(50.5);
      expect(body.progress.position).toBe('chapter-2');
      expect(body.progress.timeSpent).toBe(300);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/progress/${contentId}`,
        payload: {
          progress: 50,
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate progress range', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/progress/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          progress: 150, // Invalid: > 100
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/progress/:contentId', () => {
    beforeEach(async () => {
      // Create initial progress
      await prisma.readingProgress.create({
        data: {
          userId,
          contentId,
          progress: 25.0,
          position: 'chapter-1',
          timeSpent: 600,
        },
      });
    });

    it('should return reading progress', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/progress/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.progress.progress).toBe(25.0);
      expect(body.progress.position).toBe('chapter-1');
    });

    it('should return 0 progress for new content', async () => {
      // Create new content without progress
      const timestamp2 = Date.now() + 1;
      const newContent = await prisma.content.create({
        data: {
          title: 'New Article',
          slug: `new-article-${timestamp2}`,
          content: 'New content',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/progress/${newContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.progress.progress).toBe(0);
    });
  });

  describe('GET /api/progress/stats', () => {
    beforeEach(async () => {
      // Create multiple progress records
      const timestamp3 = Date.now() + 2;
      const content2 = await prisma.content.create({
        data: {
          title: 'Article 2',
          slug: `article-2-${timestamp3}`,
          content: 'Content 2',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
        },
      });

      await prisma.readingProgress.createMany({
        data: [
          {
            userId,
            contentId,
            progress: 100.0,
            timeSpent: 1200,
          },
          {
            userId,
            contentId: content2.id,
            progress: 50.0,
            timeSpent: 600,
          },
        ],
      });
    });

    it('should return reading statistics', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/progress/stats',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.stats.totalTimeSpent).toBe(1800);
      expect(body.stats.completedContent).toBe(1);
      expect(body.stats.inProgressContent).toBe(1);
    });
  });
});