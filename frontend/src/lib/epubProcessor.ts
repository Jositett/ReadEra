// import ePub from 'epubjs/lib/index.js'

export interface EPUBMetadata {
  title: string
  author: string
  description?: string
  isbn?: string
  publisher?: string
  language?: string
  publicationDate?: string
  subjects?: string[]
  rights?: string
}

export interface ChapterData {
  title: string
  content: string
  order: number
  slug: string
  wordCount: number
  readingTime: number
}

export interface ProcessedEPUB {
  metadata: EPUBMetadata
  chapters: ChapterData[]
  coverImage: string | null
  tableOfContents: Array<{ title: string; href: string }>
}

export class EnhancedEPUBProcessor {
  async processEPUB(file: File): Promise<ProcessedEPUB> {
    throw new Error('EPUB processing temporarily disabled')
    /*
    try {
      const arrayBuffer = await file.arrayBuffer()
      const book = ePub(arrayBuffer)
      await book.ready

      const [metadata, chapters, coverImage, tableOfContents] = await Promise.all([
        this.extractMetadata(book),
        this.parseChapters(book),
        this.extractCoverImage(book),
        this.generateTOC(book)
      ])

      return {
        metadata,
        chapters,
        coverImage,
        tableOfContents
      }
    } catch (error) {
      console.error('Error processing EPUB:', error)
      throw new Error('Failed to process EPUB file')
    }
    */
  }

  private async extractMetadata(book: any): Promise<EPUBMetadata> {
    const meta = book.package.metadata
    
    return {
      title: meta.title || 'Untitled',
      author: meta.creator || 'Unknown Author',
      description: meta.description || '',
      isbn: meta.identifier || '',
      publisher: meta.publisher || '',
      language: meta.language || 'en',
      publicationDate: meta.date || '',
      subjects: meta.subject ? [meta.subject].flat() : [],
      rights: meta.rights || ''
    }
  }

  private async extractCoverImage(book: any): Promise<string | null> {
    try {
      const coverUrl = await book.coverUrl()
      if (coverUrl) {
        return coverUrl
      }
    } catch (error) {
      console.log('No cover found in EPUB')
    }
    return null
  }

  private async parseChapters(book: any): Promise<ChapterData[]> {
    const spine = book.spine.spineItems
    const chapters: ChapterData[] = []
    
    for (let i = 0; i < spine.length; i++) {
      const item = spine[i]
      try {
        const doc = await book.load(item.href)
        const content = doc.body.innerHTML
        const textContent = doc.body.textContent || ''
        
        chapters.push({
          title: this.extractChapterTitle(content) || `Chapter ${i + 1}`,
          content: this.cleanContent(content),
          order: i + 1,
          slug: this.generateSlug(item.href, i),
          wordCount: this.countWords(textContent),
          readingTime: this.calculateReadingTime(textContent)
        })
      } catch (error) {
        console.warn(`Failed to load chapter ${i + 1}:`, error)
      }
    }
    
    return chapters
  }

  private async generateTOC(book: any): Promise<Array<{ title: string; href: string }>> {
    try {
      const navigation = await book.loaded.navigation
      return navigation.toc.map((item: any) => ({
        title: item.label,
        href: item.href
      }))
    } catch (error) {
      console.warn('Failed to extract TOC:', error)
      return []
    }
  }

  private extractChapterTitle(content: string): string | null {
    const doc = new DOMParser().parseFromString(content, 'text/html')
    const headings = doc.querySelectorAll('h1, h2, h3')
    return headings[0]?.textContent?.trim() || null
  }

  private cleanContent(content: string): string {
    const doc = new DOMParser().parseFromString(content, 'text/html')
    return doc.body.innerHTML
  }

  private generateSlug(href: string, index: number): string {
    const filename = href.split('/').pop()?.replace(/\.[^/.]+$/, '') || `chapter-${index + 1}`
    return filename.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length
  }

  private calculateReadingTime(text: string): number {
    const wordsPerMinute = 200
    const wordCount = this.countWords(text)
    return Math.ceil(wordCount / wordsPerMinute)
  }
}