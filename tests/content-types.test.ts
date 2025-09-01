import Fastify from 'fastify';
import { contentRoutes } from '../src/routes/content';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase, createTestUser } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Content Types Integration', () => {
  let app: any;
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    app = Fastify();
    
    await app.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'test-secret-key'
    });
    
    app.decorate('prisma', prisma);
    await app.register(authPlugin);
    await app.register(contentRoutes, { prefix: '/api/content' });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await cleanupDatabase();
    const user = await createTestUser();
    userId = user.id;
    authToken = generateToken({ id: user.id, email: user.email, username: user.username });
  });

  describe('BOOK Content Type', () => {
    it('should create and retrieve book with chapters', async () => {
      // Create book
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          title: 'Test Book',
          description: 'A comprehensive test book',
          content: 'This is the main book content with multiple chapters and detailed information.',
          contentType: 'BOOK',
          tier: 'FREE',
          status: 'PUBLISHED',
          metadata: {
            author: 'Test Author',
            genre: 'Fiction',
            isbn: '978-0123456789'
          }
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const createBody = JSON.parse(createResponse.body);
      expect(createBody.success).toBe(true);
      expect(createBody.content.contentType).toBe('BOOK');
      expect(createBody.content.estimatedTime).toBeGreaterThan(0);

      const bookId = createBody.content.id;

      // Add chapters to the book
      await prisma.chapter.createMany({
        data: [
          {
            contentId: bookId,
            title: 'Chapter 1: Introduction',
            slug: 'chapter-1-introduction',
            body: 'This is the introduction chapter with detailed explanations.',
            order: 1,
            wordCount: 9,
            readingTime: 1
          },
          {
            contentId: bookId,
            title: 'Chapter 2: Development',
            slug: 'chapter-2-development',
            body: 'This chapter covers the development process in great detail.',
            order: 2,
            wordCount: 10,
            readingTime: 1
          }
        ]
      });

      // Test reading view with chapters
      const readResponse = await app.inject({
        method: 'GET',
        url: `/api/content/read/${bookId}`,
        headers: { authorization: `Bearer ${authToken}` }
      });

      expect(readResponse.statusCode).toBe(200);
      const readBody = JSON.parse(readResponse.body);
      expect(readBody.success).toBe(true);
      expect(readBody.content.contentType).toBe('BOOK');
      expect(readBody.content.chapters).toBeDefined();
      expect(readBody.content.chapters).toHaveLength(2);

      // Test detail view with book-specific data
      const detailResponse = await app.inject({
        method: 'GET',
        url: `/api/content/detail/${bookId}`
      });

      expect(detailResponse.statusCode).toBe(200);
      const detailBody = JSON.parse(detailResponse.body);
      expect(detailBody.success).toBe(true);
      expect(detailBody.content.chapters).toBeDefined();
      expect(detailBody.content.chapterCount).toBe(2);
      expect(detailBody.content.totalWords).toBeDefined();
    });

    it('should handle batch chapter updates', async () => {
      // Create book
      const book = await prisma.content.create({
        data: {
          title: 'Batch Test Book',
          slug: `batch-test-book-${Date.now()}`,
          content: 'Test content',
          contentType: 'BOOK',
          authorId: userId,
          tier: 'FREE'
        }
      });

      // Batch update chapters
      const batchResponse = await app.inject({
        method: 'PUT',
        url: `/api/content/${book.id}/chapters/batch`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          chapters: [
            {
              title: 'New Chapter 1',
              body: 'This is the first chapter with comprehensive content for testing purposes.',
              order: 1
            },
            {
              title: 'New Chapter 2', 
              body: 'This is the second chapter with even more detailed content for validation.',
              order: 2
            }
          ]
        }
      });

      expect(batchResponse.statusCode).toBe(200);
      const batchBody = JSON.parse(batchResponse.body);
      expect(batchBody.success).toBe(true);
      expect(batchBody.data).toHaveLength(2);

      // Verify book metadata was updated
      const updatedBook = await prisma.content.findUnique({
        where: { id: book.id }
      });
      expect(updatedBook?.metadata).toHaveProperty('totalWords');
      expect(updatedBook?.metadata).toHaveProperty('chapterCount', 2);
      expect(updatedBook?.estimatedTime).toBeGreaterThan(0);
    });
  });

  describe('ARTICLE Content Type', () => {
    it('should create and retrieve article with article-specific data', async () => {
      // Create article
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          title: 'Test Article',
          description: 'A comprehensive test article',
          content: 'This is a detailed article about testing methodologies and best practices in software development.',
          contentType: 'ARTICLE',
          tier: 'PREMIUM',
          status: 'PUBLISHED',
          metadata: {
            tags: ['testing', 'software', 'development'],
            category: 'Technology',
            readingLevel: 'Intermediate'
          }
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const createBody = JSON.parse(createResponse.body);
      expect(createBody.success).toBe(true);
      expect(createBody.content.contentType).toBe('ARTICLE');
      expect(createBody.content.tier).toBe('PREMIUM');
      expect(createBody.content.estimatedTime).toBeGreaterThan(0);

      const articleId = createBody.content.id;

      // Test detail view with article-specific data
      const detailResponse = await app.inject({
        method: 'GET',
        url: `/api/content/detail/${articleId}`
      });

      expect(detailResponse.statusCode).toBe(200);
      const detailBody = JSON.parse(detailResponse.body);
      expect(detailBody.success).toBe(true);
      expect(detailBody.content.contentType).toBe('ARTICLE');
      expect(detailBody.content.tags).toEqual(['testing', 'software', 'development']);
      expect(detailBody.content.category).toBe('Technology');
      expect(detailBody.content.readingLevel).toBe('Intermediate');
      expect(detailBody.content.chapters).toBeUndefined(); // Articles don't have chapters
    });

    it('should not allow batch chapter updates for articles', async () => {
      // Create article
      const article = await prisma.content.create({
        data: {
          title: 'Test Article',
          slug: `test-article-${Date.now()}`,
          content: 'Article content',
          contentType: 'ARTICLE',
          authorId: userId,
          tier: 'FREE'
        }
      });

      // Try batch chapter update (should fail)
      const batchResponse = await app.inject({
        method: 'PUT',
        url: `/api/content/${article.id}/chapters/batch`,
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          chapters: [{ title: 'Test', body: 'Test', order: 1 }]
        }
      });

      expect(batchResponse.statusCode).toBe(400);
      const batchBody = JSON.parse(batchResponse.body);
      expect(batchBody.message).toBe('Batch chapter update only available for books');
    });
  });

  describe('NEWSLETTER Content Type', () => {
    it('should create and retrieve newsletter with newsletter-specific data', async () => {
      // Create newsletter
      const createResponse = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          title: 'Weekly Tech Newsletter #42',
          description: 'Latest updates in technology',
          content: 'Welcome to this week\'s newsletter featuring the latest developments in artificial intelligence, cloud computing, and software engineering practices.',
          contentType: 'NEWSLETTER',
          tier: 'FREE',
          status: 'PUBLISHED',
          metadata: {
            issueNumber: 42,
            newsletterName: 'Weekly Tech',
            subscribeUrl: 'https://example.com/subscribe',
            previousIssues: [
              { issue: 41, title: 'Previous Issue', url: 'https://example.com/41' },
              { issue: 40, title: 'Another Issue', url: 'https://example.com/40' }
            ]
          }
        }
      });

      expect(createResponse.statusCode).toBe(201);
      const createBody = JSON.parse(createResponse.body);
      expect(createBody.success).toBe(true);
      expect(createBody.content.contentType).toBe('NEWSLETTER');
      expect(createBody.content.estimatedTime).toBeGreaterThan(0);

      const newsletterId = createBody.content.id;

      // Test detail view with newsletter-specific data
      const detailResponse = await app.inject({
        method: 'GET',
        url: `/api/content/detail/${newsletterId}`
      });

      expect(detailResponse.statusCode).toBe(200);
      const detailBody = JSON.parse(detailResponse.body);
      expect(detailBody.success).toBe(true);
      expect(detailBody.content.contentType).toBe('NEWSLETTER');
      expect(detailBody.content.issueNumber).toBe(42);
      expect(detailBody.content.newsletterName).toBe('Weekly Tech');
      expect(detailBody.content.subscribeUrl).toBe('https://example.com/subscribe');
      expect(detailBody.content.previousIssues).toHaveLength(2);
      expect(detailBody.content.chapters).toBeUndefined(); // Newsletters don't have chapters
    });
  });

  describe('Content Type Filtering', () => {
    beforeEach(async () => {
      // Create content of all types
      await prisma.content.createMany({
        data: [
          {
            title: 'Test Book',
            slug: `test-book-${Date.now()}`,
            content: 'Book content',
            contentType: 'BOOK',
            status: 'PUBLISHED',
            authorId: userId,
            tier: 'FREE'
          },
          {
            title: 'Test Article',
            slug: `test-article-${Date.now()}`,
            content: 'Article content',
            contentType: 'ARTICLE',
            status: 'PUBLISHED',
            authorId: userId,
            tier: 'PREMIUM'
          },
          {
            title: 'Test Newsletter',
            slug: `test-newsletter-${Date.now()}`,
            content: 'Newsletter content',
            contentType: 'NEWSLETTER',
            status: 'PUBLISHED',
            authorId: userId,
            tier: 'FREE'
          }
        ]
      });
    });

    it('should filter content by type', async () => {
      // Test filtering by BOOK
      const bookResponse = await app.inject({
        method: 'GET',
        url: '/api/content?contentType=BOOK'
      });
      expect(bookResponse.statusCode).toBe(200);
      const bookBody = JSON.parse(bookResponse.body);
      expect(bookBody.content.every((c: any) => c.contentType === 'BOOK')).toBe(true);

      // Test filtering by ARTICLE
      const articleResponse = await app.inject({
        method: 'GET',
        url: '/api/content?contentType=ARTICLE'
      });
      expect(articleResponse.statusCode).toBe(200);
      const articleBody = JSON.parse(articleResponse.body);
      expect(articleBody.content.every((c: any) => c.contentType === 'ARTICLE')).toBe(true);

      // Test filtering by NEWSLETTER
      const newsletterResponse = await app.inject({
        method: 'GET',
        url: '/api/content?contentType=NEWSLETTER'
      });
      expect(newsletterResponse.statusCode).toBe(200);
      const newsletterBody = JSON.parse(newsletterResponse.body);
      expect(newsletterBody.content.every((c: any) => c.contentType === 'NEWSLETTER')).toBe(true);
    });

    it('should filter content by tier', async () => {
      // Test filtering by FREE tier
      const freeResponse = await app.inject({
        method: 'GET',
        url: '/api/content?tier=FREE'
      });
      expect(freeResponse.statusCode).toBe(200);
      const freeBody = JSON.parse(freeResponse.body);
      expect(freeBody.content.every((c: any) => c.tier === 'FREE')).toBe(true);

      // Test filtering by PREMIUM tier
      const premiumResponse = await app.inject({
        method: 'GET',
        url: '/api/content?tier=PREMIUM'
      });
      expect(premiumResponse.statusCode).toBe(200);
      const premiumBody = JSON.parse(premiumResponse.body);
      expect(premiumBody.content.every((c: any) => c.tier === 'PREMIUM')).toBe(true);
    });
  });

  describe('Content Type Validation', () => {
    it('should validate content type on creation', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          title: 'Invalid Content',
          content: 'Test content',
          contentType: 'INVALID_TYPE' // Invalid content type
        }
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.errors).toBeDefined();
    });

    it('should validate tier on creation', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/content',
        headers: { authorization: `Bearer ${authToken}` },
        payload: {
          title: 'Invalid Tier Content',
          content: 'Test content',
          contentType: 'ARTICLE',
          tier: 'INVALID_TIER' // Invalid tier
        }
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.errors).toBeDefined();
    });
  });
});