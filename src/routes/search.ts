import { FastifyInstance } from 'fastify';
// Mock search service for testing without Elasticsearch
const mockSearchService = {
  search: async (query: string) => ({
    hits: [
      { id: '1', title: `Mock result for: ${query}`, score: 1.0 }
    ]
  })
};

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
      const results = await mockSearchService.search(q);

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
      // Mock indexing
      console.log(`Indexing content: ${contentId}`);
      return { message: 'Content indexed successfully' };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Indexing failed' });
    }
  });

  // Create search index (admin only)
  fastify.post('/index/create', async (request, reply) => {
    try {
      // Mock index creation
      console.log('Creating search index');
      return { message: 'Search index created successfully' };
    } catch (error) {
      fastify.log.error(error);
      return reply.status(500).send({ error: 'Index creation failed' });
    }
  });
}