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
    
    // Register chapter routes
    const { chapterRoutes } = await import('../src/routes/chapters');
    await app.register(chapterRoutes, { prefix: '/api/chapters' });
    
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

  describe('Chapter Management', () => {
    let bookId: string;
    let chapterId: string;

    beforeEach(async () => {
      // Create a test book
      const timestamp = Date.now();
      const book = await prisma.content.create({
        data: {
          title: 'Test Book',
          slug: `test-book-${timestamp}`,
          content: 'Test book content',
          contentType: 'BOOK',
          status: 'PUBLISHED',
          authorId: userId,
          tier: 'FREE',
        },
      });
      bookId = book.id;

      // Create a test chapter
      const chapter = await prisma.chapter.create({
        data: {
          title: 'Test Chapter',
          body: '<h1>Test Chapter</h1><p>This is test content.</p>',
          slug: 'test-chapter',
          order: 1,
          wordCount: 10,
          readingTime: 1,
          contentId: bookId,
        },
      });
      chapterId = chapter.id;
    });

    it('should get chapters for content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/content/${bookId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(Array.isArray(body.data)).toBe(true);
      expect(body.data.length).toBeGreaterThan(0);
      expect(body.data[0].title).toBe('Test Chapter');
    });

    it('should get single chapter', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/${chapterId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.title).toBe('Test Chapter');
      expect(body.data.body).toContain('Test Chapter');
    });

    it('should create new chapter', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/chapters/content/${bookId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          title: 'New Chapter',
          body: '<h1>New Chapter</h1><p>New chapter content.</p>',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.title).toBe('New Chapter');
      expect(body.data.contentId).toBe(bookId);
    });

    it('should update chapter', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/chapters/${chapterId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          title: 'Updated Chapter Title',
          body: '<h1>Updated Content</h1><p>Updated chapter content.</p>',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data.title).toBe('Updated Chapter Title');
    });

    it('should delete chapter', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/chapters/${chapterId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);

      // Verify chapter is deleted
      const chapter = await prisma.chapter.findUnique({
        where: { id: chapterId },
      });
      expect(chapter).toBeNull();
    });

    it('should require authentication for chapter operations', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/content/${bookId}`,
      });

      expect(response.statusCode).toBe(401);
    });
  });
});