import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up database using raw SQL for better reliability
 */
export async function cleanupDatabase() {
  try {
    // Use raw SQL to delete in correct order, handling foreign keys properly
    await prisma.$executeRaw`DELETE FROM highlights`;
    await prisma.$executeRaw`DELETE FROM reading_progress`;
    await prisma.$executeRaw`DELETE FROM subscriptions`;
    await prisma.$executeRaw`DELETE FROM follows`;
    await prisma.$executeRaw`DELETE FROM content_tags`;
    await prisma.$executeRaw`DELETE FROM content`;
    await prisma.$executeRaw`DELETE FROM users`;
  } catch (error) {
    // Fallback: try individual table cleanup
    const tables = ['highlights', 'reading_progress', 'subscriptions', 'follows', 'content_tags', 'content', 'users'];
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

export { prisma };