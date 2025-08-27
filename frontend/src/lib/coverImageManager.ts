export type ContentType = 'BOOK' | 'ARTICLE' | 'NEWSLETTER'

export class CoverImageManager {
  private defaultCovers = {
    BOOK: '/images/covers/default-book.svg',
    ARTICLE: '/images/covers/default-article.svg',
    NEWSLETTER: '/images/covers/default-newsletter.svg'
  }

  async processCoverImage(
    extractedCover: string | null,
    contentType: ContentType,
    title: string,
    author: string
  ): Promise<string> {
    if (extractedCover) {
      try {
        // Convert blob URL to base64 for storage
        const response = await fetch(extractedCover)
        const blob = await response.blob()
        return URL.createObjectURL(blob)
      } catch (error) {
        console.warn('Failed to process extracted cover:', error)
      }
    }
    
    return this.getDefaultCover(contentType)
  }

  private getDefaultCover(contentType: ContentType): string {
    return this.defaultCovers[contentType]
  }

  async saveCoverToServer(coverBlob: Blob, filename: string): Promise<string> {
    // This would upload to server/cloud storage
    // For now, return a placeholder path
    return `/images/covers/uploaded-${filename}`
  }

  generateCoverFilename(title: string): string {
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
    return `${slug}-${Date.now()}.jpg`
  }
}