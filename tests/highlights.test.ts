import Fastify from 'fastify';
import { highlightRoutes } from '../src/routes/highlights';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase } from './setup';
import { generateToken } from '../src/utils/jwt';

describe('Highlights Routes', () => {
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
    
    // Register highlight routes
    await app.register(highlightRoutes, { prefix: '/api/highlights' });
    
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
      },
    });
    userId = user.id;
    authToken = generateToken({ id: user.id, email: user.email, username: user.username });

    // Create test content
    const content = await prisma.content.create({
      data: {
        title: 'Test Article',
        slug: 'test-article',
        content: 'Test content for highlighting',
        contentType: 'ARTICLE',
        status: 'PUBLISHED',
        authorId: userId,
      },
    });
    contentId = content.id;
  });

  describe('POST /api/highlights', () => {
    it('should create highlight successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/highlights',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          contentId,
          text: 'This is highlighted text',
          color: 'yellow',
          position: { start: 10, end: 30 },
          note: 'Important point',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.highlight.text).toBe('This is highlighted text');
      expect(body.highlight.color).toBe('yellow');
      expect(body.highlight.note).toBe('Important point');
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/highlights',
        payload: {
          contentId,
          text: 'Highlighted text',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should validate required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/highlights',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          contentId,
          // Missing text and position
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('GET /api/highlights/:contentId', () => {
    beforeEach(async () => {
      // Create test highlights
      await prisma.highlight.createMany({
        data: [
          {
            userId,
            contentId,
            text: 'First highlight',
            color: 'yellow',
            position: { start: 0, end: 15 },
          },
          {
            userId,
            contentId,
            text: 'Second highlight',
            color: 'blue',
            position: { start: 20, end: 35 },
            note: 'With note',
          },
        ],
      });
    });

    it('should return highlights for content', async () => {
      const response = await app.inject({
        method: 'GET',
        url: `/api/highlights/${contentId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.highlights).toHaveLength(2);
      expect(body.highlights[0].text).toBe('First highlight');
      expect(body.highlights[1].note).toBe('With note');
    });

    it('should return empty array for content without highlights', async () => {
      const newContent = await prisma.content.create({
        data: {
          title: 'New Article',
          slug: 'new-article',
          content: 'New content',
          contentType: 'ARTICLE',
          status: 'PUBLISHED',
          authorId: userId,
        },
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/highlights/${newContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.highlights).toHaveLength(0);
    });
  });

  describe('PUT /api/highlights/:highlightId', () => {
    let highlightId: string;

    beforeEach(async () => {
      const highlight = await prisma.highlight.create({
        data: {
          userId,
          contentId,
          text: 'Original text',
          color: 'yellow',
          position: { start: 0, end: 13 },
        },
      });
      highlightId = highlight.id;
    });

    it('should update highlight successfully', async () => {
      const response = await app.inject({
        method: 'PUT',
        url: `/api/highlights/${highlightId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
        payload: {
          color: 'blue',
          note: 'Updated note',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.highlight.color).toBe('blue');
      expect(body.highlight.note).toBe('Updated note');
    });

    it('should not allow updating other users highlights', async () => {
      // Create another user
      const otherUser = await prisma.user.create({
        data: {
          email: 'other@example.com',
          username: 'otheruser',
          passwordHash: 'hashedpassword',
        },
      });
      const otherToken = generateToken({ id: otherUser.id, email: otherUser.email, username: otherUser.username });

      const response = await app.inject({
        method: 'PUT',
        url: `/api/highlights/${highlightId}`,
        headers: {
          authorization: `Bearer ${otherToken}`,
        },
        payload: {
          color: 'red',
        },
      });

      expect(response.statusCode).toBe(403);
    });
  });

  describe('DELETE /api/highlights/:highlightId', () => {
    let highlightId: string;

    beforeEach(async () => {
      const highlight = await prisma.highlight.create({
        data: {
          userId,
          contentId,
          text: 'To be deleted',
          color: 'yellow',
          position: { start: 0, end: 13 },
        },
      });
      highlightId = highlight.id;
    });

    it('should delete highlight successfully', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: `/api/highlights/${highlightId}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);

      // Verify deletion
      const highlight = await prisma.highlight.findUnique({
        where: { id: highlightId },
      });
      expect(highlight).toBeNull();
    });
  });
});