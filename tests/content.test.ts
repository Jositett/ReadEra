import Fastify from 'fastify';
import { contentRoutes } from '../src/routes/content';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase, createTestUser } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Content Routes', () => {
  let app: any;
  let authToken: string;
  let userId: string;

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
    
    // Register content routes
    await app.register(contentRoutes, { prefix: '/api/content' });
    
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
  });

  describe('POST /api/content', () => {
    it('should create content successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          title: 'Test Article',
          description: 'Test description',
          content: 'This is test content',
          contentType: 'ARTICLE',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.content.title).toBe('Test Article');
      expect(body.content.slug).toBeDefined();
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/content',
        payload: {
          title: 'Test Article',
          content: 'This is test content',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('GET /api/content', () => {
    beforeEach(async () => {
      // Create test content with unique slugs
      const timestamp = Date.now();
      await prisma.content.createMany({
        data: [
          {
            title: 'Public Article',
            slug: `public-article-${timestamp}`,
            content: 'Public content',
            contentType: 'ARTICLE',
            status: 'PUBLISHED',
            authorId: userId,
            tier: 'FREE',
          },
          {
            title: 'Premium Article',
            slug: `premium-article-${timestamp}`,
            content: 'Premium content',
            contentType: 'ARTICLE',
            status: 'PUBLISHED',
            authorId: userId,
            tier: 'PREMIUM',
          },
        ],
      });
    });

    it('should return published content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/content',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.content).toHaveLength(2);
    });

    it('should filter by content type', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/content?type=ARTICLE',
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.content.every((c: any) => c.contentType === 'ARTICLE')).toBe(true);
    });
  });

  describe('GET /api/content/:slug', () => {
    let testSlug: string;
    
    beforeEach(async () => {
      const timestamp = Date.now();
      testSlug = `test-article-${timestamp}`;
      await prisma.content.create({
        data: {
          title: 'Test Article',
          slug: testSlug,
          content: 'Test content',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
          tier: 'FREE',
        },
      });
    });

    it('should return content by slug', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/content/${testSlug}`,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.content.title).toBe('Test Article');
    });

    it('should return 404 for non-existent content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/content/non-existent',
      });

      expect(response.statusCode).toBe(404);
    });
  });
});