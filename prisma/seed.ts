import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Create sample users
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@readera.com' },
    update: {},
    create: {
      email: 'admin@readera.com',
      username: 'admin',
      passwordHash: await hashPassword('admin123'),
      role: 'ADMIN',
      tier: 'PRO',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
    },
  });

  const testUser = await prisma.user.upsert({
    where: { email: 'user@readera.com' },
    update: {},
    create: {
      email: 'user@readera.com',
      username: 'testuser',
      passwordHash: await hashPassword('user123'),
      role: 'USER',
      tier: 'FREE',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=testuser',
    },
  });

  // Create sample tags
  const tags = await Promise.all([
    prisma.tag.upsert({
      where: { slug: 'fiction' },
      update: {},
      create: {
        name: 'Fiction',
        slug: 'fiction',
        description: 'Fictional stories and novels',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'technology' },
      update: {},
      create: {
        name: 'Technology',
        slug: 'technology',
        description: 'Technology and programming content',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'science' },
      update: {},
      create: {
        name: 'Science',
        slug: 'science',
        description: 'Scientific articles and research',
      },
    }),
  ]);

  // Create sample content
  const sampleContent = await prisma.content.create({
    data: {
      title: 'Getting Started with ReadEra',
      slug: 'getting-started-with-readera',
      description: 'A comprehensive guide to using ReadEra platform',
      content: `
        <h1>Welcome to ReadEra</h1>
        <p>ReadEra is a modern reading platform that helps you organize, read, and collaborate on content.</p>
        
        <h2>Features</h2>
        <ul>
          <li>Multi-format support (EPUB, PDF, Markdown)</li>
          <li>Real-time progress tracking</li>
          <li>Highlighting and annotations</li>
          <li>Collaborative reading</li>
        </ul>
        
        <h2>Getting Started</h2>
        <p>To get started with ReadEra:</p>
        <ol>
          <li>Upload your content using the upload feature</li>
          <li>Start reading and track your progress</li>
          <li>Highlight important passages</li>
          <li>Share your reading progress with others</li>
        </ol>
        
        <p>Happy reading!</p>
      `,
      contentType: 'ARTICLE',
      status: 'PUBLISHED',
      tier: 'FREE',
      authorId: adminUser.id,
      estimatedTime: 5,
      metadata: {
        wordCount: 150,
        language: 'en',
        category: 'guide',
      },
    },
  });

  // Create content tags
  await prisma.contentTag.create({
    data: {
      contentId: sampleContent.id,
      tagId: tags[1].id, // Technology tag
    },
  });

  // Create sample reading progress
  await prisma.readingProgress.create({
    data: {
      userId: testUser.id,
      contentId: sampleContent.id,
      progress: 0.3,
      timeSpent: 120, // 2 minutes
    },
  });

  // Create sample highlight
  await prisma.highlight.create({
    data: {
      userId: testUser.id,
      contentId: sampleContent.id,
      text: 'ReadEra is a modern reading platform',
      color: 'yellow',
      position: { start: 0, end: 35 },
      note: 'Key definition of the platform',
    },
  });

  console.log('✅ Database seeded successfully!');
  console.log(`👤 Admin user: admin@readera.com / admin123`);
  console.log(`👤 Test user: user@readera.com / user123`);
  console.log(`📚 Sample content created: "${sampleContent.title}"`);
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });