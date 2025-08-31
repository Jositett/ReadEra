// Client-side EPUB processing using JSZip for basic metadata extraction
import JSZip from 'jszip'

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
    try {
      console.log('Starting basic EPUB processing for:', file.name)
      const arrayBuffer = await file.arrayBuffer()
      const zip = await JSZip.loadAsync(arrayBuffer)
      
      // Extract basic metadata from OPF file
      const metadata = await this.extractBasicMetadata(zip, file.name)
      console.log('Basic metadata extracted:', metadata)
      
      // Try to extract cover image
      const coverImage = await this.extractCoverFromZip(zip)
      console.log('Cover image:', coverImage ? 'Found' : 'Not found')
      
      return {
        metadata,
        chapters: [{
          title: 'Preview',
          content: 'Full EPUB processing will happen on the server after upload.',
          order: 1,
          slug: 'preview',
          wordCount: 15,
          readingTime: 1
        }],
        coverImage,
        tableOfContents: []
      }
    } catch (error) {
      console.error('Error processing EPUB:', error)
      // Fallback to filename-based metadata
      const fileName = file.name.replace('.epub', '')
      const parts = fileName.split(' - ')
      
      return {
        metadata: {
          title: parts[0] || fileName,
          author: parts[1] || 'Unknown Author',
          description: 'EPUB will be fully processed on the server'
        },
        chapters: [{
          title: 'Upload Preview',
          content: 'This EPUB will be processed after upload.',
          order: 1,
          slug: 'preview',
          wordCount: 10,
          readingTime: 1
        }],
        coverImage: null,
        tableOfContents: []
      }
    }
  }

  private async extractBasicMetadata(zip: JSZip, fileName: string): Promise<EPUBMetadata> {
    try {
      // Find OPF file
      const containerFile = zip.file('META-INF/container.xml')
      if (!containerFile) throw new Error('No container.xml found')
      
      const containerXml = await containerFile.async('text')
      const opfPath = this.extractOPFPath(containerXml)
      
      if (opfPath) {
        const opfFile = zip.file(opfPath)
        if (opfFile) {
          const opfContent = await opfFile.async('text')
          return this.parseOPFMetadata(opfContent)
        }
      }
      
      throw new Error('Could not find OPF file')
    } catch (error) {
      console.warn('Failed to extract EPUB metadata:', error)
      // Fallback to filename parsing
      const name = fileName.replace('.epub', '')
      const parts = name.split(' - ')
      return {
        title: parts[0] || name,
        author: parts[1] || 'Unknown Author',
        description: 'Metadata will be extracted on server'
      }
    }
  }

  private async extractCoverFromZip(zip: JSZip): Promise<string | null> {
    try {
      // Common cover image locations
      const coverPaths = [
        'OEBPS/Images/cover.jpg',
        'OEBPS/images/cover.jpg',
        'OEBPS/cover.jpg',
        'Images/cover.jpg',
        'images/cover.jpg',
        'cover.jpg',
        'OEBPS/Images/cover.png',
        'OEBPS/images/cover.png',
        'OEBPS/cover.png',
        'Images/cover.png',
        'images/cover.png',
        'cover.png'
      ]
      
      for (const path of coverPaths) {
        const file = zip.file(path)
        if (file) {
          const blob = await file.async('blob')
          return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(blob)
          })
        }
      }
      
      // Try to find any image file that might be a cover
      const imageFiles = Object.keys(zip.files).filter(path => 
        /\.(jpg|jpeg|png|gif)$/i.test(path) && 
        (path.toLowerCase().includes('cover') || path.toLowerCase().includes('title'))
      )
      
      if (imageFiles.length > 0) {
        const file = zip.file(imageFiles[0])
        if (file) {
          const blob = await file.async('blob')
          return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result as string)
            reader.readAsDataURL(blob)
          })
        }
      }
    } catch (error) {
      console.warn('Failed to extract cover image:', error)
    }
    return null
  }

  private extractOPFPath(containerXml: string): string | null {
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(containerXml, 'text/xml')
      const rootfile = doc.querySelector('rootfile')
      return rootfile?.getAttribute('full-path') || null
    } catch (error) {
      console.warn('Failed to parse container.xml:', error)
      return null
    }
  }

  private parseOPFMetadata(opfContent: string): EPUBMetadata {
    try {
      const parser = new DOMParser()
      const doc = parser.parseFromString(opfContent, 'text/xml')
      
      const getMetaContent = (name: string): string => {
        const element = doc.querySelector(`metadata > dc\\:${name}, metadata > ${name}`)
        return element?.textContent?.trim() || ''
      }
      
      return {
        title: getMetaContent('title') || 'Untitled',
        author: getMetaContent('creator') || 'Unknown Author',
        description: getMetaContent('description') || '',
        isbn: getMetaContent('identifier') || '',
        publisher: getMetaContent('publisher') || '',
        language: getMetaContent('language') || 'en',
        publicationDate: getMetaContent('date') || '',
        subjects: [],
        rights: getMetaContent('rights') || ''
      }
    } catch (error) {
      console.warn('Failed to parse OPF metadata:', error)
      return {
        title: 'Unknown Title',
        author: 'Unknown Author',
        description: 'Metadata extraction failed'
      }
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