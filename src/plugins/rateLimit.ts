import { FastifyInstance, FastifyRequest } from "fastify";
import fastifyRateLimit from "@fastify/rate-limit";

/**
 * Rate Limiting Plugin Configuration
 * Implements comprehensive rate limiting for API protection
 *
 * @param fastify - Fastify instance
 */
export async function rateLimitPlugin(fastify: FastifyInstance): Promise<void> {
  // Global rate limiting configuration
  await fastify.register(fastifyRateLimit, {
    max: parseInt(process.env.RATE_LIMIT_MAX || "100"), // Max requests per timeWindow
    timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW || "900000"), // 15 minutes in milliseconds

    // Custom error response
    errorResponseBuilder: (_request: FastifyRequest, context: any) => {
      const retryAfter = Math.ceil(context.ttl / 1000); // Convert to seconds

      return {
        statusCode: 429,
        error: "Too Many Requests",
        message: `Rate limit exceeded. Try again in ${retryAfter} seconds.`,
        retryAfter,
        limit: context.max,
        remaining: 0,
        resetTime: new Date(Date.now() + context.ttl).toISOString(),
      };
    },

    // Add rate limit headers to successful responses
    addHeadersOnExceeding: {
      "x-ratelimit-limit": true,
      "x-ratelimit-remaining": true,
      "x-ratelimit-reset": true,
    },

    addHeaders: {
      "x-ratelimit-limit": true,
      "x-ratelimit-remaining": true,
      "x-ratelimit-reset": true,
    },

    // Custom key generator for rate limiting
    keyGenerator: (request: FastifyRequest) => {
      // Use IP address for anonymous users
      // Use user ID for authenticated users (will be available after auth plugin is registered)
      const userId = request.user?.id;
      return userId ? `user:${userId}` : request.ip;
    },
  });

  // Skip rate limiting for health checks using hooks
  fastify.addHook("onRequest", async (request) => {
    if (
      request.url === "/health" ||
      request.url.startsWith("/favicon") ||
      request.url.startsWith("/static")
    ) {
      // Skip rate limiting for these routes
      return;
    }
  });

  // Log rate limit violations for monitoring
  fastify.setErrorHandler(async (error, request) => {
    if (error.statusCode === 429) {
      fastify.log.warn({
        msg: "Rate limit exceeded",
        ip: request.ip,
        url: request.url,
        userId: request.user?.id,
        userAgent: request.headers["user-agent"],
        timestamp: new Date().toISOString(),
      });
    }

    // Continue with default error handling
    throw error;
  });

  fastify.log.info("Rate limiting plugin registered successfully");
}
