import { FastifyInstance } from 'fastify';
import { SearchService } from '../services/searchService';

const searchService = new SearchService();

export async function searchRoutes(fastify: FastifyInstance) {
  // Search content
  fastify.get('/search', {
    schema: {
      querystring: {
        type: 'object',
        properties: {
          q: { type: 'string', minLength: 1 },
          type: { type: 'string', enum: ['BOOK', 'ARTICLE', 'NEWSLETTER'] },
          tier: { type: 'string', enum: ['FREE', 'PREMIUM', 'PRO'] },
          author: { type: 'string' },
        },
        required: ['q'],
      },
    },
  }, async (request, reply) => {
    const { q, type, tier, author } = request.query as {
      q: string;
      type?: string;
      tier?: string;
      author?: string;
    };

    try {
      const hits = await searchService.search(q, {
        contentType: type,
        tier,
        author,
      });

      const results = hits.map((hit: any) => ({
        id: hit.id,
        title: hit.title,
        description: hit.description,
        author: hit.author,
        contentType: hit.contentType,
        tier: hit.tier,
        highlights: hit.highlights,
        score: hit.score,
      }));

      return { results };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Search failed' });
    }
  });

  // Index content (admin only)
  fastify.post('/index/:contentId', async (request, reply) => {
    const { contentId } = request.params as { contentId: string };

    try {
      await searchService.indexContent(contentId);
      return { message: 'Content indexed successfully' };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Indexing failed' });
    }
  });

  // Create search index (admin only)
  fastify.post('/index/create', async (request, reply) => {
    try {
      await searchService.createIndex();
      return { message: 'Search index created successfully' };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Index creation failed' });
    }
  });
}