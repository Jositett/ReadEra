import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up database in correct order to respect foreign key constraints
 */
export async function cleanupDatabase() {
  try {
    // Use a transaction to ensure all operations succeed or fail together
    await prisma.$transaction(async (tx) => {
      // Delete in correct order to respect foreign key constraints
      await tx.highlight.deleteMany();
      await tx.readingProgress.deleteMany();
      await tx.subscription.deleteMany();
      await tx.follow.deleteMany();
      await tx.contentTag.deleteMany();
      await tx.content.deleteMany();
      await tx.user.deleteMany();
    });
  } catch (error) {
    // If transaction fails, try individual deletions with error handling
    const tables = [
      () => prisma.highlight.deleteMany(),
      () => prisma.readingProgress.deleteMany(),
      () => prisma.subscription.deleteMany(),
      () => prisma.follow.deleteMany(),
      () => prisma.contentTag.deleteMany(),
      () => prisma.content.deleteMany(),
      () => prisma.user.deleteMany(),
    ];
    
    for (const deleteOperation of tables) {
      try {
        await deleteOperation();
      } catch (deleteError) {
        // Continue with next table even if one fails
        console.warn('Failed to delete from table:', deleteError);
      }
    }
  }
}

/**
 * Create a unique test user to avoid conflicts
 */
export async function createTestUser(suffix: string = '') {
  const timestamp = Date.now();
  return await prisma.user.create({
    data: {
      email: `test${suffix}${timestamp}@example.com`,
      username: `testuser${suffix}${timestamp}`,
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
  return await prisma.user.create({
    data: {
      email: `admin${suffix}${timestamp}@example.com`,
      username: `admin${suffix}${timestamp}`,
      passwordHash: 'hashedpassword',
      role: 'ADMIN',
    },
  });
}

export { prisma };