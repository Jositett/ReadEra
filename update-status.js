const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function updateStatus() {
  try {
    console.log('🔄 Updating uploaded book status to PUBLISHED...\n');
    
    const result = await prisma.content.updateMany({
      where: {
        title: 'After_exile_I_made_a_fortune_with_the_sign-in_system',
        status: 'DRAFT'
      },
      data: {
        status: 'PUBLISHED'
      }
    });

    console.log(`✅ Updated ${result.count} content item(s)`);
    
    // Verify the update
    const content = await prisma.content.findMany({
      where: {
        title: 'After_exile_I_made_a_fortune_with_the_sign-in_system'
      },
      select: {
        title: true,
        status: true,
        contentType: true
      }
    });
    
    console.log('\nUpdated content:');
    content.forEach(item => {
      console.log(`- "${item.title}" (${item.contentType}) - ${item.status}`);
    });

  } catch (error) {
    console.error('❌ Error updating status:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateStatus();