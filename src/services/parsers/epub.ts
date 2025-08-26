import EPub from 'epub2';
import { promisify } from 'util';

interface EPUBData {
  title: string;
  author: string;
  chapters: string[];
  metadata: Record<string, any>;
}

export async function parseEPUB(buffer: Buffer): Promise<EPUBData> {
  return new Promise((resolve, reject) => {
    const epub = new (EPub as any)(buffer);
    
    epub.on('error', reject);
    
    epub.on('end', async () => {
      try {
        const chapters: string[] = [];
        
        // Get all chapters
        for (const chapter of epub.flow) {
          const getChapter = promisify(epub.getChapter.bind(epub));
          const chapterContent = await getChapter(chapter.id);
          chapters.push(chapterContent);
        }

        resolve({
          title: epub.metadata.title || 'Untitled',
          author: epub.metadata.creator || 'Unknown Author',
          chapters,
          metadata: {
            description: epub.metadata.description,
            publisher: epub.metadata.publisher,
            language: epub.metadata.language,
            rights: epub.metadata.rights,
            identifier: epub.metadata.identifier,
          },
        });
      } catch (error) {
        reject(error);
      }
    });

    epub.parse();
  });
}