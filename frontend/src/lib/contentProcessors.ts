import { EnhancedEPUBProcessor, type ProcessedEPUB, type ChapterData } from './epubProcessor'
import { CoverImageManager, type ContentType } from './coverImageManager'

export interface ProcessedContent {
  title?: string;
  author?: string;
  description?: string;
  isbn?: string;
  publisher?: string;
  publishedDate?: string;
  language?: string;
  coverImage?: string;
  tableOfContents?: Array<{ title: string; href: string }>;
  content?: string;
  estimatedReadTime?: number;
  chapters?: ChapterData[];
}

export async function processEPUB(file: File): Promise<ProcessedContent> {
  try {
    const processor = new EnhancedEPUBProcessor()
    const coverManager = new CoverImageManager()
    
    const processed = await processor.processEPUB(file)
    
    // Process cover image
    const coverImage = await coverManager.processCoverImage(
      processed.coverImage,
      'BOOK',
      processed.metadata.title,
      processed.metadata.author
    )
    
    // Calculate total reading time
    const totalReadingTime = processed.chapters.reduce(
      (total, chapter) => total + chapter.readingTime, 
      0
    )
    
    return {
      title: processed.metadata.title,
      author: processed.metadata.author,
      description: processed.metadata.description,
      isbn: processed.metadata.isbn,
      publisher: processed.metadata.publisher,
      publishedDate: processed.metadata.publicationDate,
      language: processed.metadata.language,
      coverImage,
      tableOfContents: processed.tableOfContents,
      content: processed.chapters[0]?.content.substring(0, 2000) + '...' || '',
      estimatedReadTime: totalReadingTime,
      chapters: processed.chapters
    }
  } catch (error) {
    console.error('Error processing EPUB:', error)
    return {
      title: file.name.replace('.epub', ''),
      author: '',
      description: '',
      language: 'en',
    }
  }
}

export async function processPDF(file: File): Promise<ProcessedContent> {
  try {
    // For now, return basic metadata extracted from filename
    // In a full implementation, you would use pdf-lib or similar
    const fileName = file.name.replace('.pdf', '');
    const parts = fileName.split(' - ');
    
    return {
      title: parts[0] || fileName,
      author: parts[1] || '',
      description: '',
      language: 'en',
      estimatedReadTime: Math.ceil(file.size / 10000), // Rough estimate based on file size
    };
  } catch (error) {
    console.error('Error processing PDF:', error);
    return {
      title: file.name.replace('.pdf', ''),
      author: '',
      description: '',
      language: 'en',
    };
  }
}

export function calculateReadingTime(text: string): number {
  const wordsPerMinute = 200;
  const wordCount = text.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
}

export function validateFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type);
}

export function validateFileSize(file: File, maxSizeBytes: number): boolean {
  return file.size <= maxSizeBytes;
}