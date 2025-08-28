import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/utils/password';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting comprehensive database seed...');

  // Create 5 users with different roles
  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@readera.com' },
      update: {},
      create: {
        email: 'admin@readera.com',
        username: 'admin',
        passwordHash: await hashPassword('AdminPassword123!'),
        role: 'ADMIN',
        tier: 'PRO',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
        preferences: { theme: 'dark', fontSize: 16, notifications: true },
      },
    }),
    prisma.user.upsert({
      where: { email: 'editor@readera.com' },
      update: {},
      create: {
        email: 'editor@readera.com',
        username: 'editor',
        passwordHash: await hashPassword('EditorPassword123!'),
        role: 'EDITOR',
        tier: 'PREMIUM',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=editor',
        preferences: { theme: 'light', fontSize: 14, notifications: true },
      },
    }),
    prisma.user.upsert({
      where: { email: 'moderator@readera.com' },
      update: {},
      create: {
        email: 'moderator@readera.com',
        username: 'moderator',
        passwordHash: await hashPassword('ModeratorPassword123!'),
        role: 'MODERATOR',
        tier: 'PREMIUM',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=moderator',
        preferences: { theme: 'light', fontSize: 15, notifications: false },
      },
    }),
    prisma.user.upsert({
      where: { email: 'user1@readera.com' },
      update: {},
      create: {
        email: 'user1@readera.com',
        username: 'reader1',
        passwordHash: await hashPassword('UserPassword123!'),
        role: 'USER',
        tier: 'FREE',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=reader1',
        preferences: { theme: 'light', fontSize: 16, notifications: true },
      },
    }),
    prisma.user.upsert({
      where: { email: 'user2@readera.com' },
      update: {},
      create: {
        email: 'user2@readera.com',
        username: 'reader2',
        passwordHash: await hashPassword('UserPassword123!'),
        role: 'USER',
        tier: 'PREMIUM',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=reader2',
        preferences: { theme: 'dark', fontSize: 18, notifications: false },
      },
    }),
  ]);

  // Create 5 tags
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
    prisma.tag.upsert({
      where: { slug: 'business' },
      update: {},
      create: {
        name: 'Business',
        slug: 'business',
        description: 'Business and entrepreneurship',
      },
    }),
    prisma.tag.upsert({
      where: { slug: 'health' },
      update: {},
      create: {
        name: 'Health',
        slug: 'health',
        description: 'Health and wellness content',
      },
    }),
  ]);

  // Create 5 content items with different types
  const contents = await Promise.all([
    prisma.content.create({
      data: {
        title: 'Getting Started with ReadEra',
        slug: 'getting-started-with-readera',
        description: 'A comprehensive guide to using ReadEra platform',
        content: '<h1>Welcome to ReadEra</h1><p>ReadEra is a modern reading platform that helps you organize, read, and collaborate on content.</p><h2>Features</h2><ul><li>Multi-format support (EPUB, PDF, Markdown)</li><li>Real-time progress tracking</li><li>Highlighting and annotations</li><li>Collaborative reading</li></ul>',
        contentType: 'ARTICLE',
        status: 'PUBLISHED',
        tier: 'FREE',
        authorId: users[0].id,
        estimatedTime: 5,
        viewCount: 150,
        coverImage: '/images/covers/default-article.svg',
        metadata: { wordCount: 250, language: 'en', category: 'guide' },
      },
    }),
    prisma.content.create({
      data: {
        title: 'The Future of Web Development',
        slug: 'future-of-web-development',
        description: 'Exploring emerging trends in web development',
        content: '<h1>The Future of Web Development</h1><p>Web development is rapidly evolving with new frameworks, tools, and methodologies.</p><h2>Key Trends</h2><ul><li>Server-side rendering</li><li>Edge computing</li><li>AI integration</li><li>WebAssembly</li></ul>',
        contentType: 'ARTICLE',
        status: 'PUBLISHED',
        tier: 'PREMIUM',
        authorId: users[1].id,
        estimatedTime: 8,
        viewCount: 89,
        coverImage: '/images/covers/default-article.svg',
        metadata: { wordCount: 400, language: 'en', category: 'technology' },
      },
    }),
    prisma.content.create({
      data: {
        title: 'Weekly Tech Newsletter #1',
        slug: 'weekly-tech-newsletter-1',
        description: 'Latest updates in technology and programming',
        content: '<h1>Weekly Tech Newsletter</h1><p>Welcome to our first weekly newsletter!</p><h2>This Week</h2><ul><li>React 19 released</li><li>New TypeScript features</li><li>AI coding assistants</li></ul>',
        contentType: 'NEWSLETTER',
        status: 'PUBLISHED',
        tier: 'FREE',
        authorId: users[1].id,
        estimatedTime: 3,
        viewCount: 234,
        coverImage: '/images/covers/default-newsletter.svg',
        metadata: { wordCount: 180, language: 'en', category: 'newsletter' },
      },
    }),
    prisma.content.create({
      data: {
        title: 'JavaScript: The Complete Guide',
        slug: 'javascript-complete-guide-book',
        description: 'A comprehensive book on JavaScript programming',
        content: '<h1>JavaScript: The Complete Guide</h1><p>This book covers everything you need to know about JavaScript.</p>',
        contentType: 'BOOK',
        status: 'PUBLISHED',
        tier: 'PREMIUM',
        authorId: users[0].id,
        estimatedTime: 120,
        viewCount: 567,
        coverImage: '/images/covers/default-book.svg',
        metadata: { wordCount: 50000, language: 'en', isbn: '978-0123456789' },
      },
    }),
    prisma.content.create({
      data: {
        title: 'Draft Article on AI',
        slug: 'draft-article-on-ai',
        description: 'Work in progress article about artificial intelligence',
        content: '<h1>AI Revolution</h1><p>This is a draft article about AI...</p>',
        contentType: 'ARTICLE',
        status: 'DRAFT',
        tier: 'FREE',
        authorId: users[2].id,
        estimatedTime: 6,
        viewCount: 0,
        coverImage: '/images/covers/default-article.svg',
        metadata: { wordCount: 120, language: 'en', category: 'draft' },
      },
    }),
  ]);

  // Create chapters for the book
  const chapters = await Promise.all([
    prisma.chapter.create({
      data: {
        title: 'Introduction to JavaScript',
        body: '<h1>Introduction to JavaScript</h1><p>JavaScript is a versatile programming language...</p>',
        order: 1,
        slug: 'introduction-to-javascript',
        wordCount: 500,
        readingTime: 3,
        contentId: contents[3].id,
      },
    }),
    prisma.chapter.create({
      data: {
        title: 'Variables and Data Types',
        body: '<h1>Variables and Data Types</h1><p>Learn about JavaScript variables and data types...</p>',
        order: 2,
        slug: 'variables-and-data-types',
        wordCount: 750,
        readingTime: 4,
        contentId: contents[3].id,
      },
    }),
    prisma.chapter.create({
      data: {
        title: 'Functions and Scope',
        body: '<h1>Functions and Scope</h1><p>Understanding JavaScript functions and scope...</p>',
        order: 3,
        slug: 'functions-and-scope',
        wordCount: 900,
        readingTime: 5,
        contentId: contents[3].id,
      },
    }),
    prisma.chapter.create({
      data: {
        title: 'Objects and Arrays',
        body: '<h1>Objects and Arrays</h1><p>Working with JavaScript objects and arrays...</p>',
        order: 4,
        slug: 'objects-and-arrays',
        wordCount: 800,
        readingTime: 4,
        contentId: contents[3].id,
      },
    }),
    prisma.chapter.create({
      data: {
        title: 'Advanced Concepts',
        body: '<h1>Advanced Concepts</h1><p>Advanced JavaScript concepts and patterns...</p>',
        order: 5,
        slug: 'advanced-concepts',
        wordCount: 1200,
        readingTime: 7,
        contentId: contents[3].id,
      },
    }),
  ]);

  // Create content tags relationships
  await Promise.all([
    prisma.contentTag.create({ data: { contentId: contents[0].id, tagId: tags[1].id } }),
    prisma.contentTag.create({ data: { contentId: contents[1].id, tagId: tags[1].id } }),
    prisma.contentTag.create({ data: { contentId: contents[2].id, tagId: tags[1].id } }),
    prisma.contentTag.create({ data: { contentId: contents[3].id, tagId: tags[1].id } }),
    prisma.contentTag.create({ data: { contentId: contents[4].id, tagId: tags[2].id } }),
  ]);

  // Create reading progress for multiple users
  await Promise.all([
    prisma.readingProgress.create({
      data: {
        userId: users[3].id,
        contentId: contents[0].id,
        progress: 0.8,
        timeSpent: 240,
        position: 'chapter-2',
      },
    }),
    prisma.readingProgress.create({
      data: {
        userId: users[4].id,
        contentId: contents[0].id,
        progress: 0.3,
        timeSpent: 120,
        position: 'chapter-1',
      },
    }),
    prisma.readingProgress.create({
      data: {
        userId: users[3].id,
        contentId: contents[3].id,
        progress: 0.6,
        timeSpent: 1800,
        position: 'chapter-3',
      },
    }),
    prisma.readingProgress.create({
      data: {
        userId: users[4].id,
        contentId: contents[1].id,
        progress: 1.0,
        timeSpent: 480,
        position: 'end',
      },
    }),
    prisma.readingProgress.create({
      data: {
        userId: users[3].id,
        contentId: contents[2].id,
        progress: 0.5,
        timeSpent: 90,
        position: 'middle',
      },
    }),
  ]);

  // Create highlights for different users and content
  await Promise.all([
    prisma.highlight.create({
      data: {
        userId: users[3].id,
        contentId: contents[0].id,
        text: 'ReadEra is a modern reading platform',
        color: 'yellow',
        position: { start: 0, end: 35 },
        note: 'Key definition of the platform',
      },
    }),
    prisma.highlight.create({
      data: {
        userId: users[4].id,
        contentId: contents[0].id,
        text: 'Multi-format support',
        color: 'blue',
        position: { start: 100, end: 120 },
        note: 'Important feature',
      },
    }),
    prisma.highlight.create({
      data: {
        userId: users[3].id,
        contentId: contents[1].id,
        text: 'Server-side rendering',
        color: 'green',
        position: { start: 200, end: 220 },
        note: 'Key trend in web development',
      },
    }),
    prisma.highlight.create({
      data: {
        userId: users[4].id,
        contentId: contents[3].id,
        text: 'JavaScript is a versatile programming language',
        color: 'orange',
        position: { start: 50, end: 95 },
        note: 'Core concept',
      },
    }),
    prisma.highlight.create({
      data: {
        userId: users[3].id,
        contentId: contents[2].id,
        text: 'React 19 released',
        color: 'purple',
        position: { start: 150, end: 167 },
        note: 'Latest news',
      },
    }),
  ]);

  // Create follows relationships
  await Promise.all([
    prisma.follow.create({ data: { followerId: users[3].id, followingId: users[0].id } }),
    prisma.follow.create({ data: { followerId: users[4].id, followingId: users[0].id } }),
    prisma.follow.create({ data: { followerId: users[3].id, followingId: users[1].id } }),
    prisma.follow.create({ data: { followerId: users[4].id, followingId: users[1].id } }),
    prisma.follow.create({ data: { followerId: users[3].id, followingId: users[2].id } }),
  ]);

  // Create subscriptions
  await Promise.all([
    prisma.subscription.create({
      data: {
        userId: users[1].id,
        tier: 'PREMIUM',
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        stripeId: 'sub_premium_editor',
      },
    }),
    prisma.subscription.create({
      data: {
        userId: users[2].id,
        tier: 'PREMIUM',
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        stripeId: 'sub_premium_moderator',
      },
    }),
    prisma.subscription.create({
      data: {
        userId: users[4].id,
        tier: 'PREMIUM',
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        stripeId: 'sub_premium_reader2',
      },
    }),
    prisma.subscription.create({
      data: {
        userId: users[0].id,
        tier: 'PRO',
        status: 'ACTIVE',
        currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        stripeId: 'sub_pro_admin',
      },
    }),
    prisma.subscription.create({
      data: {
        userId: users[3].id,
        tier: 'FREE',
        status: 'ACTIVE',
        currentPeriodEnd: null,
        stripeId: null,
      },
    }),
  ]);

  console.log('✅ Comprehensive database seeded successfully!');
  console.log('\n👥 Users created:');
  console.log(`   🔑 Admin: admin@readera.com / AdminPassword123!`);
  console.log(`   ✏️  Editor: editor@readera.com / EditorPassword123!`);
  console.log(`   🛡️  Moderator: moderator@readera.com / ModeratorPassword123!`);
  console.log(`   👤 User 1: user1@readera.com / UserPassword123!`);
  console.log(`   👤 User 2: user2@readera.com / UserPassword123!`);
  console.log('\n📚 Content created:');
  contents.forEach((content, i) => {
    console.log(`   ${i + 1}. "${content.title}" (${content.contentType})`);
  });
  console.log('\n📖 Chapters created: 5 chapters for JavaScript book');
  console.log('\n🏷️  Tags created: 5 tags (Fiction, Technology, Science, Business, Health)');
  console.log('\n📊 Sample data:');
  console.log('   - 5 reading progress records');
  console.log('   - 5 highlights across different content');
  console.log('   - 5 follow relationships');
  console.log('   - 5 subscription records');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });