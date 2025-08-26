import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up database in correct order to respect foreign key constraints
 */
export async function cleanupDatabase() {
  // Delete in order to respect foreign key constraints
  // First delete all dependent records
  await prisma.highlight.deleteMany();
  await prisma.readingProgress.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.contentTag.deleteMany();
  
  // Then delete content (depends on users)
  await prisma.content.deleteMany();
  
  // Finally delete users (no dependencies)
  await prisma.user.deleteMany();
}

export { prisma };