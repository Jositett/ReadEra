import { marked } from 'marked';
import matter from 'gray-matter';

interface MarkdownData {
  title: string;
  processedContent: string;
  metadata: Record<string, any>;
}

export async function parseMarkdown(content: string): Promise<MarkdownData> {
  try {
    // Parse frontmatter
    const { data: frontmatter, content: markdownContent } = matter(content);
    
    // Convert markdown to HTML
    const processedContent = await marked(markdownContent);
    
    // Extract title from frontmatter or first heading
    let title = frontmatter.title;
    if (!title) {
      const titleMatch = markdownContent.match(/^#\s+(.+)$/m);
      title = titleMatch ? titleMatch[1] : 'Untitled';
    }
    
    return {
      title,
      processedContent,
      metadata: {
        ...frontmatter,
        wordCount: markdownContent.split(/\s+/).length,
        hasCodeBlocks: /```/.test(markdownContent),
        hasTables: /\|/.test(markdownContent),
      },
    };
  } catch (error) {
    throw new Error(`Failed to parse Markdown: ${error.message}`);
  }
}