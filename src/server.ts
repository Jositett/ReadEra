import Fastify from "fastify";
import { PrismaClient } from "@prisma/client";
import dotenv from "dotenv";
import path from "path";

// Import plugins
import { helmetPlugin } from "./plugins/helmet";
import { rateLimitPlugin } from "./plugins/rateLimit";
import authPlugin from "./plugins/auth";
import { errorHandlerPlugin } from "./plugins/errorHandler";
import websocketPlugin from "./plugins/websocket"; // Enable WebSocket

// Import routes
import { authRoutes } from "./routes/auth";
import { healthRoutes } from "./routes/health";
import { apiRoutes } from "./routes/api";
import { contentRoutes } from "./routes/content";
import { progressRoutes } from "./routes/progress";
import { userRoutes } from "./routes/users";
import { uploadRoutes } from "./routes/upload";
import { highlightRoutes } from "./routes/highlights";
import { searchRoutes } from "./routes/search";
import { adminRoutes } from "./routes/admin";
import { chapterRoutes } from "./routes/chapters";
// import websocketPlugin from "./plugins/websocket"; // Temporarily disabled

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
  // Increase body size limits for large content
  bodyLimit: 100 * 1024 * 1024, // 100MB for JSON payloads
  // Request ID generation for better tracing
  genReqId: () => {
    return `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },
});

// Add Prisma to Fastify instance for use in routes
fastify.decorate("prisma", prisma);

// Register plugins in the correct order
const registerPlugins = async () => {
  try {
    // 1. Direct CORS registration
    await fastify.register(import("@fastify/cors"), {
      origin: true,
      credentials: true,
      methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"]
    });
    
    // 2. Security plugins
    await fastify.register(helmetPlugin);

    // 2. File upload support
    await fastify.register(import("@fastify/multipart"), {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
        files: 10, // Max 10 files per request
        fieldSize: 100 * 1024 * 1024, // 100MB for form fields
      },
    });

    // 3. Static file serving for uploads
    await fastify.register(import("@fastify/static"), {
      root: path.join(process.cwd(), "uploads"),
      prefix: "/uploads/",
    });
    
    // 4. Static file serving for images
    await fastify.register(import("@fastify/static"), {
      root: path.join(process.cwd(), "frontend", "public"),
      prefix: "/Images/",
      decorateReply: false
    });

    // 5. Rate limiting
    await fastify.register(rateLimitPlugin);

    // 6. Authentication (register JWT plugin)
    await fastify.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'your-secret-key'
    });
    
    // 7. Custom auth plugin
    await fastify.register(authPlugin);

    // Runtime check: ensure the auth plugin exposed the authenticate decorator
    try {
      const authType = typeof (fastify as any).authenticate;
      if (authType !== 'function') {
        fastify.log.error({ msg: 'Post-register check: fastify.authenticate is NOT a function', type: authType });
      } else {
        fastify.log.info('Post-register check: fastify.authenticate is a function and available to routes');
      }
      const optType = typeof (fastify as any).authenticateOptional;
      fastify.log.info({ msg: 'Post-register check: authenticateOptional type', type: optType });
    } catch (e) {
      fastify.log.error({ msg: 'Error during post-register auth checks', error: e instanceof Error ? e.message : String(e) });
    }
    
    fastify.log.info(`JWT Secret configured: ${(process.env.JWT_SECRET || 'your-secret-key').substring(0, 10)}...`);

    // 8. Error handling (register last)
    await fastify.register(errorHandlerPlugin);

    // 9. WebSocket (real-time)
    await fastify.register(websocketPlugin);

    fastify.log.info("All plugins registered successfully");
    fastify.log.info(`Environment JWT_SECRET: ${process.env.JWT_SECRET ? 'Set' : 'Not set'}`);
    fastify.log.info(`Using JWT Secret: ${(process.env.JWT_SECRET || 'your-secret-key').substring(0, 10)}...`);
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

    // Content management routes (requires auth for create/update/delete)
    await fastify.register(contentRoutes, { prefix: "/api/content" });

    // Reading progress routes (requires auth)
    await fastify.register(progressRoutes, { prefix: "/api/progress" });

    // User management routes (requires auth for most operations)
    await fastify.register(userRoutes, { prefix: "/api/users" });

    // File upload routes (requires auth)
    await fastify.register(uploadRoutes, { prefix: "/api/upload" });

    // Highlight management routes (requires auth)
    await fastify.register(highlightRoutes, { prefix: "/api/highlights" });

    // Search routes (requires auth)
    await fastify.register(searchRoutes, { prefix: "/api/search" });

    // Admin routes (requires admin role)
    await fastify.register(adminRoutes, { prefix: "/api/admin" });

    // Chapter management routes (requires auth)
    await fastify.register(chapterRoutes, { prefix: "/api/chapters" });

    fastify.log.info("All routes registered successfully");
    fastify.log.info("📝 Users API: Available at /api/users");
    fastify.log.info("📁 Upload API: Available at /api/upload");
    fastify.log.info("🖍️ Highlights API: Available at /api/highlights");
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
process.on("SIGUSR2", () => gracefulShutdown("SIGUSR2")); // For tsx watch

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
    fastify.log.info(`📝 Content API: Available at /api/content`);
    fastify.log.info(`📊 Progress API: Available at /api/progress`);
    fastify.log.info(`👥 Users API: Available at /api/users`);
    fastify.log.info(`📁 Upload API: Available at /api/upload`);
    fastify.log.info(`🖍️ Highlights API: Available at /api/highlights`);
    fastify.log.info(`🔍 Search API: Available at /api/search`);
    fastify.log.info(`🔌 WebSocket: Real-time collaboration enabled`);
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

// Start the application only if not in test environment
if (process.env.NODE_ENV !== 'test') {
  start();
}
