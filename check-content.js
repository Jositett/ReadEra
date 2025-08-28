const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkContent() {
  try {
    console.log('🔍 Checking content in database...\n');
    
    const content = await prisma.content.findMany({
      select: {
        id: true,
        title: true,
        contentType: true,
        status: true,
        createdAt: true,
        author: {
          select: {
            username: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    console.log(`📊 Total content items: ${content.length}\n`);
    
    if (content.length > 0) {
      console.log('📋 Content list:');
      content.forEach((item, index) => {
        console.log(`${index + 1}. "${item.title}" (${item.contentType}) - ${item.status}`);
        console.log(`   Author: ${item.author.username}`);
        console.log(`   Created: ${item.createdAt.toISOString()}`);
        console.log(`   ID: ${item.id}\n`);
      });
    } else {
      console.log('❌ No content found in database');
    }

  } catch (error) {
    console.error('❌ Error checking content:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkContent();