import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // Create test users
  const hashedPassword = await bcrypt.hash('password123', 12);
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@readera.com' },
    update: {},
    create: {
      email: 'admin@readera.com',
      username: 'admin',
      passwordHash: hashedPassword,
      role: 'ADMIN',
      tier: 'PRO',
    },
  });

  const testUser = await prisma.user.upsert({
    where: { email: 'user@readera.com' },
    update: {},
    create: {
      email: 'user@readera.com',
      username: 'testuser',
      passwordHash: hashedPassword,
      role: 'USER',
      tier: 'FREE',
    },
  });

  console.log('👥 Created users:', { admin: adminUser.id, user: testUser.id });

  // Create sample books
  const book1 = await prisma.content.upsert({
    where: { slug: 'the-great-gatsby' },
    update: {},
    create: {
      title: 'The Great Gatsby',
      slug: 'the-great-gatsby',
      description: 'A classic American novel about the Jazz Age',
      content: 'In my younger and more vulnerable years my father gave me some advice that I\'ve carried with me ever since...',
      contentType: 'BOOK',
      status: 'PUBLISHED',
      tier: 'FREE',
      authorId: adminUser.id,
      coverImage: '/images/covers/gatsby.jpg',
      estimatedTime: 180,
      metadata: {
        author: 'F. Scott Fitzgerald',
        genre: 'Classic Literature',
        publishedYear: 1925,
        isbn: '978-0-7432-7356-5'
      }
    },
  });

  const book2 = await prisma.content.upsert({
    where: { slug: 'to-kill-a-mockingbird' },
    update: {},
    create: {
      title: 'To Kill a Mockingbird',
      slug: 'to-kill-a-mockingbird',
      description: 'A gripping tale of racial injustice and childhood innocence',
      content: 'When I was almost six and Jem was nearly ten, our summertime boundaries...',
      contentType: 'BOOK',
      status: 'PUBLISHED',
      tier: 'PREMIUM',
      authorId: adminUser.id,
      coverImage: '/images/covers/mockingbird.jpg',
      estimatedTime: 200,
      metadata: {
        author: 'Harper Lee',
        genre: 'Classic Literature',
        publishedYear: 1960,
        isbn: '978-0-06-112008-4'
      }
    },
  });

  const book3 = await prisma.content.upsert({
    where: { slug: 'modern-javascript-guide' },
    update: {},
    create: {
      title: 'Modern JavaScript Guide',
      slug: 'modern-javascript-guide',
      description: 'Complete guide to modern JavaScript development',
      content: 'JavaScript has evolved significantly over the years...',
      contentType: 'BOOK',
      status: 'PUBLISHED',
      tier: 'FREE',
      authorId: testUser.id,
      coverImage: '/images/covers/js-guide.jpg',
      estimatedTime: 120,
      metadata: {
        author: 'Tech Author',
        genre: 'Programming',
        publishedYear: 2024,
        tags: ['javascript', 'programming', 'web-development']
      }
    },
  });

  console.log('📚 Created books:', { 
    book1: book1.id, 
    book2: book2.id, 
    book3: book3.id 
  });

  // Create chapters for books
  await prisma.chapter.createMany({
    data: [
      {
        contentId: book1.id,
        title: 'Chapter 1: The Narrator',
        slug: 'chapter-1-the-narrator',
        body: 'In my younger and more vulnerable years my father gave me some advice that I\'ve carried with me ever since. "Whenever you feel like criticizing anyone," he told me, "just remember that all the people in this world haven\'t had the advantages that you\'ve had."',
        order: 1,
        wordCount: 45,
        readingTime: 1
      },
      {
        contentId: book1.id,
        title: 'Chapter 2: The Valley of Ashes',
        slug: 'chapter-2-the-valley-of-ashes',
        body: 'About half way between West Egg and New York the motor road hastily joins the railroad and runs beside it for a quarter of a mile, so as to shrink away from a certain desolate area of land.',
        order: 2,
        wordCount: 38,
        readingTime: 1
      },
      {
        contentId: book3.id,
        title: 'Introduction to Modern JavaScript',
        slug: 'introduction-to-modern-javascript',
        body: 'JavaScript has evolved significantly since its creation in 1995. Modern JavaScript includes features like arrow functions, async/await, destructuring, and modules that make development more efficient and enjoyable.',
        order: 1,
        wordCount: 32,
        readingTime: 1
      },
      {
        contentId: book3.id,
        title: 'ES6+ Features',
        slug: 'es6-features',
        body: 'ECMAScript 2015 (ES6) introduced many new features including let/const, template literals, classes, and promises. These features have become essential tools for modern JavaScript developers.',
        order: 2,
        wordCount: 28,
        readingTime: 1
      }
    ]
  });

  // Create sample articles
  const article1 = await prisma.content.upsert({
    where: { slug: 'web-development-trends-2024' },
    update: {},
    create: {
      title: 'Web Development Trends 2024',
      slug: 'web-development-trends-2024',
      description: 'Latest trends shaping web development',
      content: 'The web development landscape continues to evolve rapidly. In 2024, we\'re seeing exciting developments in AI integration, serverless architecture, and progressive web apps...',
      contentType: 'ARTICLE',
      status: 'PUBLISHED',
      tier: 'FREE',
      authorId: testUser.id,
      estimatedTime: 8,
      metadata: {
        tags: ['web-development', 'trends', '2024'],
        category: 'Technology',
        readingLevel: 'Intermediate'
      }
    },
  });

  // Create sample newsletter
  const newsletter1 = await prisma.content.upsert({
    where: { slug: 'tech-weekly-issue-42' },
    update: {},
    create: {
      title: 'Tech Weekly - Issue #42',
      slug: 'tech-weekly-issue-42',
      description: 'Weekly roundup of tech news and insights',
      content: 'Welcome to this week\'s edition of Tech Weekly! This week we\'re covering the latest in AI developments, new framework releases, and industry insights...',
      contentType: 'NEWSLETTER',
      status: 'PUBLISHED',
      tier: 'FREE',
      authorId: adminUser.id,
      estimatedTime: 5,
      metadata: {
        issueNumber: 42,
        newsletterName: 'Tech Weekly',
        subscribeUrl: 'https://readera.com/subscribe/tech-weekly',
        previousIssues: [
          { issue: 41, title: 'AI Revolution Continues', url: '/tech-weekly-issue-41' },
          { issue: 40, title: 'Cloud Computing Updates', url: '/tech-weekly-issue-40' }
        ]
      }
    },
  });

  console.log('📄 Created articles and newsletters:', { 
    article1: article1.id, 
    newsletter1: newsletter1.id 
  });

  console.log('✅ Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });