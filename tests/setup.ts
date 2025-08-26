import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

/**
 * Clean up database in correct order to respect foreign key constraints
 */
export async function cleanupDatabase() {
  // Delete in order to respect foreign key constraints
  await prisma.highlight.deleteMany();
  await prisma.readingProgress.deleteMany();
  await prisma.subscription.deleteMany();
  await prisma.follow.deleteMany();
  await prisma.contentTag.deleteMany();
  await prisma.content.deleteMany();
  await prisma.user.deleteMany();
}

export { prisma };