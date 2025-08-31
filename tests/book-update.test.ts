import Fastify from 'fastify';
import { contentRoutes } from '../src/routes/content';
import { chapterRoutes } from '../src/routes/chapters';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase, createTestUser } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Book Update Integration', () => {
  let app: any;
  let authToken: string;
  let userId: string;
  let bookId: string;

  beforeAll(async () => {
    app = Fastify();
    
    await app.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'test-secret-key'
    });
    
    app.decorate('prisma', prisma);
    await app.register(authPlugin);
    await app.register(contentRoutes, { prefix: '/api/content' });
    await app.register(chapterRoutes, { prefix: '/api/chapters' });
    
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

    // Create a test book with chapters
    const book = await prisma.content.create({
      data: {
        title: 'Test Book',
        slug: `test-book-${Date.now()}`,
        content: 'Test book content',
        contentType: 'BOOK',
        status: 'DRAFT',
        authorId: userId,
        tier: 'FREE',
      },
    });
    bookId = book.id;

    // Create initial chapters
    await prisma.chapter.createMany({
      data: [
        {
          contentId: bookId,
          title: 'Chapter 1',
          slug: 'chapter-1',
          body: 'This is the first chapter content.',
          order: 1,
          wordCount: 6,
          readingTime: 1,
        },
        {
          contentId: bookId,
          title: 'Chapter 2',
          slug: 'chapter-2',
          body: 'This is the second chapter content.',
          order: 2,
          wordCount: 6,
          readingTime: 1,
        },
      ],
    });
  });

  describe('Batch Chapter Updates', () => {
    it('should update multiple chapters when book is saved', async () => {
      const chapters = await prisma.chapter.findMany({
        where: { contentId: bookId },
        orderBy: { order: 'asc' }
      });

      const updatedChapters = [
        {
          id: chapters[0].id,
          title: 'Updated Chapter 1',
          body: 'This is the updated first chapter with more content to test word counting.',
          order: 1,
        },
        {
          id: chapters[1].id,
          title: 'Updated Chapter 2',
          body: 'This is the updated second chapter with even more content for testing.',
          order: 2,
        },
        {
          title: 'New Chapter 3',
          body: 'This is a brand new third chapter added during the update.',
          order: 3,
        },
      ];

      const response = await app.inject({
        method: 'PUT',
        url: `/api/content/${bookId}/chapters/batch`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          chapters: updatedChapters,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveLength(3);

      // Verify chapters were updated in database
      const dbChapters = await prisma.chapter.findMany({
        where: { contentId: bookId },
        orderBy: { order: 'asc' }
      });

      expect(dbChapters).toHaveLength(3);
      expect(dbChapters[0].title).toBe('Updated Chapter 1');
      expect(dbChapters[1].title).toBe('Updated Chapter 2');
      expect(dbChapters[2].title).toBe('New Chapter 3');

      // Verify word counts were calculated
      expect(dbChapters[0].wordCount).toBeGreaterThan(6);
      expect(dbChapters[1].wordCount).toBeGreaterThan(6);
      expect(dbChapters[2].wordCount).toBeGreaterThan(6);

      // Verify book metadata was updated
      const updatedBook = await prisma.content.findUnique({
        where: { id: bookId }
      });
      expect(updatedBook?.metadata).toHaveProperty('totalWords');
      expect(updatedBook?.metadata).toHaveProperty('chapterCount', 3);
    });

    it('should require authentication for batch updates', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/content/${bookId}/chapters/batch`,
        payload: {
          chapters: [{ title: 'Test', body: 'Test', order: 1 }],
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should require ownership for batch updates', async () => {
      const otherUser = await createTestUser();
      const otherToken = generateToken({ 
        id: otherUser.id, 
        email: otherUser.email, 
        username: otherUser.username 
      });

      const response = await app.inject({
        method: 'PUT',
        url: `/api/content/${bookId}/chapters/batch`,
        headers: {
          authorization: `Bearer ${otherToken}`,
        },
        payload: {
          chapters: [{ title: 'Test', body: 'Test', order: 1 }],
        },
      });

      expect(response.statusCode).toBe(403);
    });

    it('should only work for books', async () => {
      // Create an article
      const article = await prisma.content.create({
        data: {
          title: 'Test Article',
          slug: `test-article-${Date.now()}`,
          content: 'Test article content',
          contentType: 'ARTICLE',
          status: 'DRAFT',
          authorId: userId,
          tier: 'FREE',
        },
      });

      const response = await app.inject({
        method: 'PUT',
        url: `/api/content/${article.id}/chapters/batch`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          chapters: [{ title: 'Test', body: 'Test', order: 1 }],
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.message).toBe('Batch chapter update only available for books');
    });
  });

  describe('Version Control Integration', () => {
    it('should create version when significant changes are made', async () => {
      const response = await app.inject({
        method: 'POST',
        url: `/api/content/${bookId}/versions`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          description: 'Before major chapter updates',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.version).toBeDefined();
      expect(body.version.description).toBe('Before major chapter updates');
    });

    it('should retrieve version history', async () => {
      // Create a version first
      await app.inject({
        method: 'POST',
        url: `/api/content/${bookId}/versions`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          description: 'Test version',
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/content/${bookId}/versions`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(Array.isArray(body.versions)).toBe(true);
      expect(body.versions.length).toBeGreaterThan(0);
    });
  });

  describe('Complete Book Update Workflow', () => {
    it('should handle complete book update with chapters and versioning', async () => {
      // 1. Create a version before update
      const versionResponse = await app.inject({
        method: 'POST',
        url: `/api/content/${bookId}/versions`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          description: 'Before complete book update',
        },
      });
      expect(versionResponse.statusCode).toBe(200);

      // 2. Update book metadata
      const bookUpdateResponse = await app.inject({
        method: 'PUT',
        url: `/api/content/${bookId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          title: 'Updated Test Book',
          description: 'Updated book description',
          metadata: { author: 'Test Author', genre: 'Fiction' },
        },
      });
      expect(bookUpdateResponse.statusCode).toBe(200);

      // 3. Update chapters in batch
      const chapters = await prisma.chapter.findMany({
        where: { contentId: bookId },
        orderBy: { order: 'asc' }
      });

      const chapterUpdateResponse = await app.inject({
        method: 'PUT',
        url: `/api/content/${bookId}/chapters/batch`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          chapters: [
            {
              id: chapters[0].id,
              title: 'Completely Rewritten Chapter 1',
              body: 'This chapter has been completely rewritten with new content and ideas.',
              order: 1,
            },
            {
              id: chapters[1].id,
              title: 'Enhanced Chapter 2',
              body: 'This chapter has been enhanced with additional details and better flow.',
              order: 2,
            },
          ],
        },
      });
      expect(chapterUpdateResponse.statusCode).toBe(200);

      // 4. Verify final state
      const finalBook = await prisma.content.findUnique({
        where: { id: bookId },
        include: { chapters: { orderBy: { order: 'asc' } } }
      });

      expect(finalBook?.title).toBe('Updated Test Book');
      expect(finalBook?.description).toBe('Updated book description');
      expect(finalBook?.chapters).toHaveLength(2);
      expect(finalBook?.chapters[0].title).toBe('Completely Rewritten Chapter 1');
      expect(finalBook?.chapters[1].title).toBe('Enhanced Chapter 2');
      expect(finalBook?.metadata).toHaveProperty('totalWords');
      expect(finalBook?.estimatedTime).toBeGreaterThan(0);
    });
  });
});