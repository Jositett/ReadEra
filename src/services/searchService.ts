import { Client } from '@elastic/elasticsearch';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class SearchService {
  private client: Client;
  private index = 'readera-content';

  constructor() {
    this.client = new Client({
      node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
    });
  }

  async indexContent(contentId: string) {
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

    const result = await this.client.search({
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

  async deleteContent(contentId: string) {
    await this.client.delete({
      index: this.index,
      id: contentId,
    });
  }

  async createIndex() {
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