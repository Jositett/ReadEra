import Fastify from 'fastify';
import { contentRoutes } from '../src/routes/content';
import { chapterRoutes } from '../src/routes/chapters';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase, createTestUser } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Reading Routes - Simple Test', () => {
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

  describe('GET /api/content/read/:id', () => {
    let contentId: string;

    beforeEach(async () => {
      const timestamp = Date.now();
      const content = await prisma.content.create({
        data: {
          title: 'Test Reading Content',
          slug: `test-reading-${timestamp}`,
          content: '<p>This is test content for reading.</p>',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
          tier: 'FREE',
          estimatedTime: 5,
        },
      });
      contentId = content.id;
    });

    it('should get content for reading with authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/content/read/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(contentId);
      expect(data.content.title).toBe('Test Reading Content');
      expect(data.content.content).toBeDefined();
      expect(data.content.author).toBeDefined();
      expect(data.message).toBe('Content retrieved for reading');
    });

    it('should get content for reading without authentication for published content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/content/read/${contentId}`,
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(contentId);
    });

    it('should return 404 for non-existent content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/content/read/non-existent-id',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(false);
      expect(data.message).toBe('Content not found');
    });
  });

  describe('GET /api/content/detail/:id', () => {
    let contentId: string;

    beforeEach(async () => {
      const timestamp = Date.now();
      const content = await prisma.content.create({
        data: {
          title: 'Test Detail Content',
          slug: `test-detail-${timestamp}`,
          content: '<p>This is test content for details.</p>',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
          tier: 'FREE',
          estimatedTime: 5,
          metadata: {
            tags: ['test', 'article'],
            category: 'Technology'
          }
        },
      });
      contentId = content.id;
    });

    it('should get content details with type-specific data', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/content/detail/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(contentId);
      expect(data.content._count).toBeDefined();
      expect(data.content.tags).toEqual(['test', 'article']);
      expect(data.content.category).toBe('Technology');
      expect(data.message).toBe('Content details retrieved successfully');
    });
  });

  describe('Book with Chapters', () => {
    let bookId: string;

    beforeEach(async () => {
      const timestamp = Date.now();
      const book = await prisma.content.create({
        data: {
          title: 'Test Book',
          slug: `test-book-${timestamp}`,
          content: '<p>This is a test book.</p>',
          contentType: 'BOOK',
          status: 'PUBLISHED',
          authorId: userId,
          tier: 'FREE',
          estimatedTime: 30,
        },
      });
      bookId = book.id;

      // Create chapters
      await prisma.chapter.createMany({
        data: [
          {
            contentId: bookId,
            title: 'Chapter 1',
            slug: 'chapter-1',
            body: '<p>First chapter content</p>',
            order: 1,
            metadata: {}
          },
          {
            contentId: bookId,
            title: 'Chapter 2', 
            slug: 'chapter-2',
            body: '<p>Second chapter content</p>',
            order: 2,
            metadata: {}
          }
        ]
      });
    });

    it('should include chapters when reading a book', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/content/read/${bookId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content.chapters).toBeDefined();
      expect(data.content.chapters).toHaveLength(2);
      expect(data.content.chapters[0].title).toBe('Chapter 1');
      expect(data.content.chapters[1].title).toBe('Chapter 2');
    });

    it('should get chapters with reading time calculation', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/chapters/content/${bookId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(2);
      expect(data.data[0].wordCount).toBeDefined();
      expect(data.data[0].readingTime).toBeDefined();
      expect(data.data[0].body).toBeDefined();
    });
  });
});