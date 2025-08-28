import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import { helmetPlugin } from '../src/plugins/helmet';
import { rateLimitPlugin } from '../src/plugins/rateLimit';
import authPlugin from '../src/plugins/auth';
import { errorHandlerPlugin } from '../src/plugins/errorHandler';
import { authRoutes } from '../src/routes/auth';
import { contentRoutes } from '../src/routes/content';
import { userRoutes } from '../src/routes/users';
import { uploadRoutes } from '../src/routes/upload';
import { highlightRoutes } from '../src/routes/highlights';
import { progressRoutes } from '../src/routes/progress';
import { searchRoutes } from '../src/routes/search';
import { adminRoutes } from '../src/routes/admin';
import { chapterRoutes } from '../src/routes/chapters';

const prisma = new PrismaClient();

/**
 * Create a test Fastify app instance with minimal plugins and routes
 */
export async function createTestApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: false });
  
  // Add Prisma to app instance
  app.decorate('prisma', prisma);
  
  // Register minimal plugins
  await app.register(import('@fastify/jwt'), {
    secret: 'test-secret-key'
  });
  
  // Simple auth decorators
  app.decorate('authenticate', async function(request: any) {
    try {
      await request.jwtVerify();
    } catch (err) {
      throw new Error('Unauthorized');
    }
  });
  
  app.decorate('authenticateOptional', async function(request: any) {
    try {
      await request.jwtVerify();
    } catch (err) {
      // Optional auth - don't throw error
    }
  });
  
  // Register routes without prefixes to avoid conflicts
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(contentRoutes, { prefix: '/api/content' });
  await app.register(userRoutes, { prefix: '/api/users' });
  await app.register(uploadRoutes, { prefix: '/api/upload' });
  await app.register(highlightRoutes, { prefix: '/api/highlights' });
  await app.register(progressRoutes, { prefix: '/api/progress' });
  await app.register(searchRoutes, { prefix: '/api/search' });
  await app.register(adminRoutes, { prefix: '/api/admin' });
  await app.register(chapterRoutes, { prefix: '/api/chapters' });
  
  // Don't start the server, just return the app for injection testing
  return app;
}

/**
 * Clean up database using raw SQL for better reliability
 */
export async function cleanupDatabase() {
  try {
    // Use raw SQL to delete in correct order, handling foreign keys properly
    await prisma.$executeRaw`DELETE FROM chapters`;
    await prisma.$executeRaw`DELETE FROM highlights`;
    await prisma.$executeRaw`DELETE FROM reading_progress`;
    await prisma.$executeRaw`DELETE FROM subscriptions`;
    await prisma.$executeRaw`DELETE FROM follows`;
    await prisma.$executeRaw`DELETE FROM content_tags`;
    await prisma.$executeRaw`DELETE FROM content`;
    await prisma.$executeRaw`DELETE FROM users`;
  } catch (error) {
    // Fallback: try individual table cleanup
    const tables = ['chapters', 'highlights', 'reading_progress', 'subscriptions', 'follows', 'content_tags', 'content', 'users'];
    for (const table of tables) {
      try {
        await prisma.$executeRawUnsafe(`DELETE FROM ${table}`);
      } catch (e) {
        console.warn(`Failed to clean ${table}:`, e);
      }
    }
  }
}

/**
 * Create a unique test user to avoid conflicts
 */
export async function createTestUser(suffix: string = '') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return await prisma.user.create({
    data: {
      email: `test${suffix}${timestamp}${random}@example.com`,
      username: `testuser${suffix}${timestamp}${random}`,
      passwordHash: 'hashedpassword',
      role: 'USER',
    },
  });
}

/**
 * Create a unique admin user to avoid conflicts
 */
export async function createAdminUser(suffix: string = '') {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  return await prisma.user.create({
    data: {
      email: `admin${suffix}${timestamp}${random}@example.com`,
      username: `admin${suffix}${timestamp}${random}`,
      passwordHash: 'hashedpassword',
      role: 'ADMIN',
    },
  });
}

/**
 * Create test content with optional parameters
 */
export async function createTestContent(authorId: string, options: any = {}) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(7);
  
  const defaultData = {
    title: `Test Content ${timestamp}${random}`,
    slug: `test-content-${timestamp}-${random}`,
    description: 'Test content description',
    content: '<p>This is test content for reading.</p>',
    contentType: 'ARTICLE',
    status: 'PUBLISHED',
    tier: 'FREE',
    authorId,
    estimatedTime: 5,
    metadata: {}
  };
  
  return await prisma.content.create({
    data: { ...defaultData, ...options }
  });
}

export { prisma };