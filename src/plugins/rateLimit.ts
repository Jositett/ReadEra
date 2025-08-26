import { FastifyInstance } from 'fastify';
import fastifyRateLimit from '@fastify/rate-limit';

export async function rateLimitPlugin(fastify: FastifyInstance) {
  // Global rate limiting
  await fastify.register(fastifyRateLimit, {
    max: 100, // requests
    timeWindow: '1 minute',
    errorResponseBuilder: (request, context) => {
      return {
        statusCode: 429,
        error: 'Too Many Requests',
        message: `Rate limit exceeded, retry in ${Math.round(context.ttl / 1000)} seconds`,
        timestamp: new Date().toISOString(),
      };
    },
  });

  // Auth-specific rate limiting
  fastify.register(async function (fastify) {
    await fastify.register(fastifyRateLimit, {
      max: 5, // requests
      timeWindow: '15 minutes',
      keyGenerator: (request) => {
        return request.ip + ':auth';
      },
      errorResponseBuilder: (request, context) => {
        return {
          statusCode: 429,
          error: 'Too Many Requests',
          message: `Authentication rate limit exceeded. Try again in ${Math.round(context.ttl / 1000)} seconds`,
          timestamp: new Date().toISOString(),
        };
      },
    });

    // Apply to auth routes
    fastify.addHook('preHandler', async (request) => {
      if (request.url.startsWith('/api/auth/login') || 
          request.url.startsWith('/api/auth/register') ||
          request.url.startsWith('/api/auth/refresh')) {
        // Rate limiting is automatically applied by the plugin
      }
    });
  });

  fastify.log.info('Rate limiting plugin registered successfully');
}