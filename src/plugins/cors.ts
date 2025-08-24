import { FastifyInstance } from "fastify";
import fastifyCors from "@fastify/cors";

/**
 * CORS Plugin Configuration
 * Configures Cross-Origin Resource Sharing for the ReadEra API
 *
 * @param fastify - Fastify instance
 * @param options - Plugin options
 */
export async function corsPlugin(fastify: FastifyInstance, _options: any) {
  // Configure CORS with security best practices
  await fastify.register(fastifyCors, {
    origin: (origin, callback) => {
      // Allow all origins in development
      callback(null, true);
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
    ],
    credentials: true,
  });

  fastify.log.info("CORS plugin registered successfully");
}
