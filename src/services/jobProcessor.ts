import { Worker } from 'bullmq';
import { ContentProcessor } from './contentProcessor';
import { SearchService } from './searchService';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const contentProcessor = new ContentProcessor();
const searchService = new SearchService();

// Content processing worker
export const contentWorker = new Worker('content-processing', async (job) => {
  const { fileBuffer, contentType, userId } = job.data;
  
  try {
    job.updateProgress(10);
    
    const buffer = Buffer.from(fileBuffer, 'base64');
    let processedData;

    job.updateProgress(30);

    switch (contentType) {
      case 'application/epub+zip':
        processedData = await contentProcessor.processEPUB(buffer);
        break;
      case 'application/pdf':
        processedData = await contentProcessor.processPDF(buffer);
        break;
      case 'text/markdown':
        processedData = await contentProcessor.processMarkdown(buffer);
        break;
      default:
        throw new Error(`Unsupported content type: ${contentType}`);
    }

    job.updateProgress(70);

    // Create content in database
    const content = await prisma.content.create({
      data: {
        title: processedData.title,
        slug: processedData.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        content: processedData.content,
        contentType: getContentType(contentType),
        authorId: userId,
        estimatedTime: processedData.estimatedTime,
        metadata: processedData.metadata,
        status: 'PUBLISHED',
      },
    });

    job.updateProgress(90);

    // Index in Elasticsearch
    await searchService.indexContent(content.id);

    job.updateProgress(100);

    return { contentId: content.id, message: 'Content processed successfully' };
  } catch (error) {
    throw new Error(`Content processing failed: ${error.message}`);
  }
}, {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
});

// Email notification worker
export const emailWorker = new Worker('email-notifications', async (job) => {
  const { type, recipient, data } = job.data;
  
  // Email sending logic would go here
  console.log(`Sending ${type} email to ${recipient}`, data);
  
  return { message: 'Email sent successfully' };
}, {
  connection: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
  },
});

function getContentType(mimeType: string) {
  switch (mimeType) {
    case 'application/epub+zip':
      return 'BOOK';
    case 'application/pdf':
      return 'BOOK';
    case 'text/markdown':
      return 'ARTICLE';
    default:
      return 'ARTICLE';
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  await contentWorker.close();
  await emailWorker.close();
  process.exit(0);
});