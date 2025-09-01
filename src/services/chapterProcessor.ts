import { PrismaClient } from '@prisma/client';
import JSZip from 'jszip';
import { JSDOM } from 'jsdom';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

export interface ChapterData {
  title: string;
  slug: string;
  body: string;
  order: number;
  wordCount: number;
  readingTime: number;
  metadata?: any;
}

export interface ExtractedImage {
  originalPath: string;
  newPath: string;
  filename: string;
  mimetype: string;
}

export interface EPUBProcessingResult {
  chapters: ChapterData[];
  coverImageUrl?: string;
  metadata?: any;
}

export class ChapterProcessor {
  private readonly UPLOAD_DIR = path.join(process.cwd(), 'uploads');
  private readonly IMAGES_DIR = path.join(this.UPLOAD_DIR, 'epub-images');
  private readonly COVERS_DIR = path.join(this.UPLOAD_DIR, 'covers');
  
  constructor(private prisma: PrismaClient) {}

  private async extractImages(zipContent: JSZip, contentId: string): Promise<Map<string, string>> {
    const imageMap = new Map<string, string>();
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'];
    
    // Ensure images directory exists
    const contentImagesDir = path.join(this.IMAGES_DIR, contentId);
    await mkdir(contentImagesDir, { recursive: true });
    
    // Find all image files in the EPUB
    const imageFiles = Object.keys(zipContent.files).filter(filename => {
      const ext = path.extname(filename).toLowerCase();
      return imageExtensions.includes(ext) && !zipContent.files[filename].dir;
    });
    
    for (const imagePath of imageFiles) {
      try {
        const imageFile = zipContent.files[imagePath];
        const imageBuffer = await imageFile.async('nodebuffer');
        
        // Generate new filename
        const originalName = path.basename(imagePath);
        const timestamp = Date.now();
        const newFilename = `${timestamp}-${originalName.replace(/[^a-zA-Z0-9.-]/g, '')}`;
        const newPath = path.join(contentImagesDir, newFilename);
        
        // Save image to disk
        await writeFile(newPath, imageBuffer);
        
        // Map original path to new URL
        const imageUrl = `/uploads/epub-images/${contentId}/${newFilename}`;
        imageMap.set(imagePath, imageUrl);
        
        // Also map common variations of the path
        const pathVariations = [
          imagePath,
          path.basename(imagePath),
          imagePath.replace(/^OEBPS\//, ''),
          imagePath.replace(/^OPS\//, ''),
          imagePath.replace(/^Images\//, ''),
          imagePath.replace(/^images\//, '')
        ];
        
        pathVariations.forEach(variation => {
          imageMap.set(variation, imageUrl);
        });
        
      } catch (error) {
        console.error(`Failed to extract image ${imagePath}:`, error);
      }
    }
    
    return imageMap;
  }
  
  private processImageReferences(htmlContent: string, imageMap: Map<string, string>): string {
    let processedContent = htmlContent;
    
    // Replace image src attributes
    processedContent = processedContent.replace(/src=["']([^"']+)["']/g, (match, src) => {
      // Try to find the image in our map
      const newUrl = imageMap.get(src) || 
                     imageMap.get(path.basename(src)) ||
                     imageMap.get(src.replace(/^.*\//, ''));
      
      return newUrl ? `src="${newUrl}"` : match;
    });
    
    // Replace CSS background-image references
    processedContent = processedContent.replace(/background-image:\s*url\(["']?([^"')]+)["']?\)/g, (match, src) => {
      const newUrl = imageMap.get(src) || 
                     imageMap.get(path.basename(src)) ||
                     imageMap.get(src.replace(/^.*\//, ''));
      
      return newUrl ? `background-image: url("${newUrl}")` : match;
    });
    
    // Ensure all remaining /uploads/ paths are absolute
    processedContent = processedContent.replace(/src="\/uploads\//g, 'src="http://localhost:4000/uploads/');
    
    return processedContent;
  }

  private async extractCoverImage(zipContent: JSZip, contentId: string): Promise<string | null> {
    try {
      console.log(`[DEBUG] Starting cover extraction for content ${contentId}`);
      // Ensure covers directory exists
      await mkdir(this.COVERS_DIR, { recursive: true });
      
      // Common cover image paths in EPUB files
      const coverPaths = [
        'OEBPS/Images/cover.jpg',
        'OEBPS/images/cover.jpg', 
        'OEBPS/cover.jpg',
        'OPS/Images/cover.jpg',
        'OPS/images/cover.jpg',
        'OPS/cover.jpg',
        'Images/cover.jpg',
        'images/cover.jpg',
        'cover.jpg',
        'OEBPS/Images/cover.png',
        'OEBPS/images/cover.png',
        'OEBPS/cover.png', 
        'OPS/Images/cover.png',
        'OPS/images/cover.png',
        'OPS/cover.png',
        'Images/cover.png',
        'images/cover.png',
        'cover.png'
      ];
      
      // Try common cover paths first
      console.log(`[DEBUG] Checking ${coverPaths.length} common cover paths`);
      for (const coverPath of coverPaths) {
        const coverFile = zipContent.files[coverPath];
        if (coverFile && !coverFile.dir) {
          console.log(`[DEBUG] Found cover at ${coverPath}`);
          const coverBuffer = await coverFile.async('nodebuffer');
          const extension = path.extname(coverPath);
          const filename = `epub-cover-${contentId}-${Date.now()}${extension}`;
          const filepath = path.join(this.COVERS_DIR, filename);
          
          await writeFile(filepath, coverBuffer);
          const coverUrl = `/uploads/covers/${filename}`;
          console.log(`[DEBUG] Cover saved as ${coverUrl}`);
          return coverUrl;
        }
      }
      
      // If no standard cover found, look for any image with "cover" in the name
      console.log(`[DEBUG] Looking for images with 'cover' or 'title' in name`);
      const imageFiles = Object.keys(zipContent.files).filter(filename => {
        const ext = path.extname(filename).toLowerCase();
        const name = filename.toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) && 
               (name.includes('cover') || name.includes('title')) &&
               !zipContent.files[filename].dir;
      });
      
      console.log(`[DEBUG] Found ${imageFiles.length} potential cover images:`, imageFiles);
      
      if (imageFiles.length > 0) {
        console.log(`[DEBUG] Using first image: ${imageFiles[0]}`);
        const coverFile = zipContent.files[imageFiles[0]];
        const coverBuffer = await coverFile.async('nodebuffer');
        const extension = path.extname(imageFiles[0]);
        const filename = `epub-cover-${contentId}-${Date.now()}${extension}`;
        const filepath = path.join(this.COVERS_DIR, filename);
        
        await writeFile(filepath, coverBuffer);
        const coverUrl = `/uploads/covers/${filename}`;
        console.log(`[DEBUG] Alternative cover saved as ${coverUrl}`);
        return coverUrl;
      }
      
      // Last resort: check first few images in the EPUB
      console.log(`[DEBUG] Checking first few images as potential covers`);
      const allImages = Object.keys(zipContent.files).filter(filename => {
        const ext = path.extname(filename).toLowerCase();
        return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext) && !zipContent.files[filename].dir;
      }).slice(0, 3); // Check first 3 images
      
      console.log(`[DEBUG] Found ${allImages.length} total images:`, allImages);
      
      if (allImages.length > 0) {
        console.log(`[DEBUG] Using first available image: ${allImages[0]}`);
        const coverFile = zipContent.files[allImages[0]];
        const coverBuffer = await coverFile.async('nodebuffer');
        const extension = path.extname(allImages[0]);
        const filename = `epub-cover-${contentId}-${Date.now()}${extension}`;
        const filepath = path.join(this.COVERS_DIR, filename);
        
        await writeFile(filepath, coverBuffer);
        const coverUrl = `/uploads/covers/${filename}`;
        console.log(`[DEBUG] Fallback cover saved as ${coverUrl}`);
        return coverUrl;
      }
      
      console.log(`[DEBUG] No cover image found for content ${contentId}`);
      return null;
    } catch (error) {
      console.error(`[DEBUG] Failed to extract cover image for ${contentId}:`, error);
      return null;
    }
  }

  async processEPUBChapters(fileBuffer: Buffer, contentId?: string): Promise<ChapterData[]> {
    try {
      const zip = new JSZip();
      const zipContent = await zip.loadAsync(fileBuffer);
      
      // Extract images if contentId is provided
      let imageMap = new Map<string, string>();
      if (contentId) {
        imageMap = await this.extractImages(zipContent, contentId);
      }
      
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
        let body = bodyElement?.innerHTML || chapterContent;
        
        // Process image references if we have an image map
        if (imageMap.size > 0) {
          body = this.processImageReferences(body, imageMap);
        }
        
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
            textLength: textContent.length,
            hasImages: imageMap.size > 0,
            extractedImages: imageMap.size
          }
        });
      }
      
      return chapters;
    } catch (error) {
      console.error('Error processing EPUB chapters:', error);
      return [];
    }
  }

  async processEPUBWithCover(fileBuffer: Buffer, contentId: string): Promise<EPUBProcessingResult> {
    try {
      const zip = new JSZip();
      const zipContent = await zip.loadAsync(fileBuffer);
      
      // Extract cover image
      const coverImageUrl = await this.extractCoverImage(zipContent, contentId);
      
      // Process chapters
      const chapters = await this.processEPUBChapters(fileBuffer, contentId);
      
      return {
        chapters,
        coverImageUrl,
        metadata: {
          hasImages: chapters.some(ch => ch.metadata?.hasImages),
          totalChapters: chapters.length,
          totalWords: chapters.reduce((sum, ch) => sum + ch.wordCount, 0)
        }
      };
    } catch (error) {
      console.error('Error processing EPUB with cover:', error);
      return {
        chapters: [],
        coverImageUrl: null
      };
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

  async cleanupContentImages(contentId: string): Promise<void> {
    try {
      const contentImagesDir = path.join(this.IMAGES_DIR, contentId);
      const { rmdir } = await import('fs/promises');
      await rmdir(contentImagesDir, { recursive: true });
    } catch (error) {
      console.error(`Failed to cleanup images for content ${contentId}:`, error);
    }
  }
}