import { Queue } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { parseEPUB } from './parsers/epub';
import { parsePDF } from './parsers/pdf';
import { parseMarkdown } from './parsers/markdown';

const prisma = new PrismaClient();

export class ContentProcessor {
  private queue = new Queue('content-processing', {
    connection: {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
    },
  });

  async processFile(fileBuffer: Buffer, contentType: string, userId: string) {
    const job = await this.queue.add('process-content', {
      fileBuffer: fileBuffer.toString('base64'),
      contentType,
      userId,
      timestamp: Date.now(),
    });

    return job.id;
  }

  async processEPUB(buffer: Buffer) {
    const { title, author, chapters, metadata } = await parseEPUB(buffer);
    return {
      title,
      author,
      content: chapters.join('\n\n'),
      metadata,
      estimatedTime: this.calculateReadTime(chapters.join(' ')),
    };
  }

  async processPDF(buffer: Buffer) {
    const { title, content, metadata } = await parsePDF(buffer);
    return {
      title,
      content,
      metadata,
      estimatedTime: this.calculateReadTime(content),
    };
  }

  async processMarkdown(buffer: Buffer) {
    const content = buffer.toString('utf-8');
    const { title, processedContent, metadata } = await parseMarkdown(content);
    return {
      title,
      content: processedContent,
      metadata,
      estimatedTime: this.calculateReadTime(processedContent),
    };
  }

  private calculateReadTime(text: string): number {
    const wordsPerMinute = 200;
    const wordCount = text.split(/\s+/).length;
    return Math.ceil(wordCount / wordsPerMinute);
  }

  async updateContentStatus(contentId: string, status: 'PROCESSING' | 'COMPLETED' | 'FAILED') {
    await prisma.content.update({
      where: { id: contentId },
      data: { 
        metadata: {
          processingStatus: status,
          processedAt: new Date().toISOString(),
        }
      },
    });
  }
}