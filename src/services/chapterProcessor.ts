import { PrismaClient } from '@prisma/client';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';

export interface ChapterData {
  title: string;
  slug: string;
  body: string;
  order: number;
  wordCount: number;
  readingTime: number;
  metadata?: any;
}

export class ChapterProcessor {
  constructor(private prisma: PrismaClient) {}

  async processEPUBChapters(fileBuffer: Buffer): Promise<ChapterData[]> {
    try {
      const zip = new JSZip();
      const zipContent = await zip.loadAsync(fileBuffer);
      
      // Find OPF file
      const opfFile = Object.keys(zipContent.files).find(name => 
        name.endsWith('.opf') || name.includes('content.opf')
      );
      
      if (!opfFile) {
        throw new Error('Invalid EPUB: No OPF file found');
      }
      
      const opfContent = await zipContent.files[opfFile].async('text');
      const dom = new JSDOM(opfContent, { contentType: 'text/xml' });
      const opfDoc = dom.window.document;
      
      // Get spine items (reading order)
      const spineItems = Array.from(opfDoc.querySelectorAll('spine itemref'));
      const chapters: ChapterData[] = [];
      
      for (let i = 0; i < spineItems.length; i++) {
        const itemref = spineItems[i];
        const idref = itemref.getAttribute('idref');
        
        if (!idref) continue;
        
        // Find corresponding manifest item
        const manifestItem = opfDoc.querySelector(`item[id="${idref}"]`);
        if (!manifestItem) continue;
        
        const href = manifestItem.getAttribute('href');
        if (!href) continue;
        
        // Get chapter file
        const chapterFile = zipContent.files[href] || 
                           zipContent.files[`OEBPS/${href}`] ||
                           zipContent.files[`OPS/${href}`];
        
        if (!chapterFile) continue;
        
        const chapterContent = await chapterFile.async('text');
        const chapterDom = new JSDOM(chapterContent, { contentType: 'text/html' });
        const chapterDoc = chapterDom.window.document;
        
        // Extract title and content
        const titleElement = chapterDoc.querySelector('h1, h2, h3, title');
        const title = titleElement?.textContent || `Chapter ${i + 1}`;
        
        const bodyElement = chapterDoc.querySelector('body');
        const body = bodyElement?.innerHTML || chapterContent;
        
        let slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `chapter-${i + 1}`;
        
        // Ensure unique slug by appending order number
        slug = `${slug}-${i + 1}`;
        
        const textContent = body.replace(/<[^>]*>/g, '');
        const wordCount = textContent.split(/\s+/).filter(word => word.length > 0).length;
        const readingTime = Math.ceil(wordCount / 200); // 200 words per minute
        
        chapters.push({
          title,
          slug,
          body,
          order: i + 1,
          wordCount,
          readingTime,
          metadata: {
            originalHref: href,
            textLength: textContent.length
          }
        });
      }
      
      return chapters;
    } catch (error) {
      console.error('Error processing EPUB chapters:', error);
      return [];
    }
  }

  async createChaptersFromContent(contentId: string, chapters: ChapterData[]): Promise<void> {
    try {
      // Delete existing chapters
      await this.prisma.chapter.deleteMany({
        where: { contentId }
      });
      
      // Create new chapters
      for (const chapter of chapters) {
        await this.prisma.chapter.create({
          data: {
            contentId,
            title: chapter.title,
            slug: chapter.slug,
            body: chapter.body,
            order: chapter.order,
            wordCount: chapter.wordCount,
            readingTime: chapter.readingTime,
            metadata: chapter.metadata || {}
          }
        });
      }
    } catch (error) {
      console.error('Error creating chapters:', error);
      throw error;
    }
  }

  async updateChapterOrder(contentId: string, chapterIds: string[]): Promise<void> {
    try {
      for (let i = 0; i < chapterIds.length; i++) {
        await this.prisma.chapter.update({
          where: { id: chapterIds[i] },
          data: { order: i + 1 }
        });
      }
    } catch (error) {
      console.error('Error updating chapter order:', error);
      throw error;
    }
  }

  async getChaptersByContent(contentId: string) {
    return this.prisma.chapter.findMany({
      where: { contentId },
      orderBy: { order: 'asc' }
    });
  }
}