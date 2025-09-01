import { Client } from '@elastic/elasticsearch';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class SearchService {
  private client: Client | null = null;
  private index = 'readera-content';
  private elasticsearchAvailable = false;

  constructor() {
    try {
      this.client = new Client({
        node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
      });
      // Test connection
      this.testConnection();
    } catch (error) {
      console.warn('Elasticsearch not available, falling back to database search');
    }
  }

  private async testConnection() {
    try {
      if (this.client) {
        await this.client.ping();
        this.elasticsearchAvailable = true;
      }
    } catch (error) {
      this.elasticsearchAvailable = false;
    }
  }

  async indexContent(contentId: string) {
    if (!this.elasticsearchAvailable || !this.client) {
      // Skip indexing if Elasticsearch is not available
      return;
    }

    const content = await prisma.content.findUnique({
      where: { id: contentId },
      include: { author: true },
    });

    if (!content) return;

    await this.client.index({
      index: this.index,
      id: contentId,
      body: {
        title: content.title,
        description: content.description,
        content: content.content,
        contentType: content.contentType,
        tier: content.tier,
        author: content.author.username,
        tags: (content.metadata as any)?.tags || [],
        createdAt: content.createdAt,
        updatedAt: content.updatedAt,
      },
    });
  }

  async search(query: string, filters: {
    contentType?: string;
    tier?: string;
    author?: string;
  } = {}) {
    if (this.elasticsearchAvailable && this.client) {
      return this.elasticsearchSearch(query, filters);
    } else {
      return this.databaseSearch(query, filters);
    }
  }

  private async elasticsearchSearch(query: string, filters: {
    contentType?: string;
    tier?: string;
    author?: string;
  }) {
    const must: any[] = [
      {
        multi_match: {
          query,
          fields: ['title^3', 'description^2', 'content', 'author'],
          type: 'best_fields',
          fuzziness: 'AUTO',
        },
      },
    ];

    if (filters.contentType) {
      must.push({ term: { contentType: filters.contentType } });
    }
    if (filters.tier) {
      must.push({ term: { tier: filters.tier } });
    }
    if (filters.author) {
      must.push({ term: { author: filters.author } });
    }

    const result = await this.client!.search({
      index: this.index,
      body: {
        query: { bool: { must } },
        highlight: {
          fields: {
            title: {},
            description: {},
            content: { fragment_size: 150, number_of_fragments: 3 },
          },
        },
        size: 20,
      },
    });

    return (result as any).body.hits.hits.map((hit: any) => ({
      id: hit._id,
      score: hit._score,
      ...hit._source,
      highlights: hit.highlight,
    }));
  }

  private async databaseSearch(query: string, filters: {
    contentType?: string;
    tier?: string;
    author?: string;
  }) {
    const where: any = {
      status: 'PUBLISHED',
      OR: [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { content: { contains: query, mode: 'insensitive' } },
      ],
    };

    if (filters.contentType) {
      where.contentType = filters.contentType;
    }
    if (filters.tier) {
      where.tier = filters.tier;
    }
    if (filters.author) {
      where.author = {
        username: { contains: filters.author, mode: 'insensitive' }
      };
    }

    const results = await prisma.content.findMany({
      where,
      include: {
        author: {
          select: { username: true }
        }
      },
      take: 20,
      orderBy: {
        updatedAt: 'desc'
      }
    });

    return results.map(content => ({
      id: content.id,
      title: content.title,
      description: content.description,
      author: content.author.username,
      contentType: content.contentType,
      tier: content.tier,
      score: 1.0,
      highlights: {}
    }));
  }

  async deleteContent(contentId: string) {
    if (!this.elasticsearchAvailable || !this.client) {
      return;
    }
    
    await this.client.delete({
      index: this.index,
      id: contentId,
    });
  }

  async createIndex() {
    if (!this.elasticsearchAvailable || !this.client) {
      return;
    }
    
    const exists = await this.client.indices.exists({ index: this.index });
    
    if (!(exists as any).body) {
      await this.client.indices.create({
        index: this.index,
        body: {
          mappings: {
            properties: {
              title: { type: 'text', analyzer: 'standard' },
              description: { type: 'text', analyzer: 'standard' },
              content: { type: 'text', analyzer: 'standard' },
              contentType: { type: 'keyword' },
              tier: { type: 'keyword' },
              author: { type: 'keyword' },
              tags: { type: 'keyword' },
              createdAt: { type: 'date' },
              updatedAt: { type: 'date' },
            },
          },
        },
      });
    }
  }
}