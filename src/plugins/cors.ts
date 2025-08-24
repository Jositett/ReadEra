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
      // In production, only allow specific origins
      const allowedOrigins = [
        process.env.FRONTEND_URL,
        process.env.MOBILE_URL,
        // Add other allowed origins as needed
      ].filter(Boolean) as string[];

      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) {
        callback(null, true);
        return;
      }

      // In development, allow all origins
      if (process.env.NODE_ENV === "development") {
        callback(null, true);
        return;
      }

      // In production, check against allowed origins
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        fastify.log.warn(`Blocked CORS request from origin: ${origin}`);
        callback(new Error("Not allowed by CORS"), false);
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
      "Access-Control-Request-Method",
      "Access-Control-Request-Headers",
    ],
    exposedHeaders: ["X-Total-Count", "X-Rate-Limit-Remaining"],
    credentials: true,
    maxAge: 86400, // 24 hours
    optionsSuccessStatus: 200, // Some legacy browsers choke on 204
  });

  fastify.log.info("CORS plugin registered successfully");
}
