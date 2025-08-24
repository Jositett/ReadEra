import Fastify from "fastify";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";

// Import plugins
import { corsPlugin } from "./plugins/cors";
import { helmetPlugin } from "./plugins/helmet";
import { rateLimitPlugin } from "./plugins/rateLimit";
import { authPlugin } from "./plugins/auth";
import { errorHandlerPlugin } from "./plugins/errorHandler";

// Import routes
import { authRoutes } from "./routes/auth";
import { healthRoutes } from "./routes/health";
import { apiRoutes } from "./routes/api";

// Load environment variables
dotenv.config();

// Initialize Prisma
export const prisma = new PrismaClient({
  log:
    process.env.NODE_ENV === "development"
      ? ["query", "error", "warn"]
      : ["error"],
});

// Create Fastify instance with enhanced configuration
const fastify = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || "info",
    transport:
      process.env.NODE_ENV === "development"
        ? {
            target: "pino-pretty",
            options: {
              translateTime: "HH:MM:ss Z",
              ignore: "pid,hostname",
            },
          }
        : undefined,
  },
  // Enhanced Fastify configuration
  disableRequestLogging: false,
  ignoreTrailingSlash: true,
  caseSensitive: false,
  // Request ID generation for better tracing
  genReqId: (_req) => {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },
});

// Add Prisma to Fastify instance for use in routes
fastify.decorate("prisma", prisma);

// Register plugins in the correct order
const registerPlugins = async () => {
  try {
    // 1. Security plugins (register first)
    await fastify.register(helmetPlugin);
    await fastify.register(corsPlugin);

    // 2. Rate limiting
    await fastify.register(rateLimitPlugin);

    // 3. Authentication
    await fastify.register(authPlugin);

    // 4. Error handling (register last)
    await fastify.register(errorHandlerPlugin);

    fastify.log.info("All plugins registered successfully");
  } catch (error) {
    fastify.log.error({
      msg: "Failed to register plugins",
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};

// Register routes
const registerRoutes = async () => {
  try {
    // Health routes (no auth required)
    await fastify.register(healthRoutes, { prefix: "/health" });

    // API information routes (no auth required)
    await fastify.register(apiRoutes);

    // Authentication routes (no auth required for login/register)
    await fastify.register(authRoutes, { prefix: "/auth" });

    fastify.log.info("All routes registered successfully");
  } catch (error) {
    fastify.log.error({
      msg: "Failed to register routes",
      error: error instanceof Error ? error.message : String(error),
    });
    throw error;
  }
};

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  fastify.log.info(`Received ${signal}, shutting down gracefully`);

  try {
    // Close Fastify server
    await fastify.close();

    // Close Prisma connection
    await prisma.$disconnect();

    fastify.log.info("Graceful shutdown completed");
    process.exit(0);
  } catch (error) {
    fastify.log.error({
      msg: "Error during graceful shutdown",
      error: error instanceof Error ? error.message : String(error),
    });
    process.exit(1);
  }
};

// Register signal handlers for graceful shutdown
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

// Start server
const start = async () => {
  try {
    // Register plugins and routes
    await registerPlugins();
    await registerRoutes();

    const port = parseInt(process.env.PORT || "4000");
    const host = process.env.HOST || "0.0.0.0";

    // Start the server
    await fastify.listen({ port, host });

    fastify.log.info(
      `🚀 ReadEra API server listening on http://${host}:${port}`,
    );
    fastify.log.info(
      `📊 Environment: ${process.env.NODE_ENV || "development"}`,
    );
    fastify.log.info(`🔒 Security: Helmet, CORS, Rate Limiting enabled`);
    fastify.log.info(`🔐 Authentication: JWT with refresh tokens enabled`);
    fastify.log.info(`📚 Database: Prisma with PostgreSQL connected`);
    fastify.log.info(`🏥 Health checks: Available at /health`);
  } catch (err) {
    fastify.log.error({
      msg: "Failed to start server",
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  }
};

// Handle uncaught exceptions and unhandled rejections
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Start the application
start();
