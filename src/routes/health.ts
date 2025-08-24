import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { successResponse } from "../utils/response";

/**
 * Health Check Routes
 * Provides endpoints for monitoring application health and status
 */
export async function healthRoutes(fastify: FastifyInstance) {
  // Basic health check endpoint
  fastify.get(
    "/health",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const health = {
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || "development",
      };

      return reply.send(successResponse(health, "Health check successful"));
    },
  );

  // Detailed health check with database connectivity
  fastify.get(
    "/health/detailed",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const checks = {
        database: false,
        redis: false,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
      };

      // Check database connectivity
      try {
        if (fastify.prisma) {
          await fastify.prisma.$queryRaw`SELECT 1`;
          checks.database = true;
        }
      } catch (error: any) {
        fastify.log.error({
          msg: "Database health check failed",
          error: error.message,
          timestamp: new Date().toISOString(),
        });
      }

      // Check Redis connectivity (if available)
      try {
        // Redis check would go here if Redis is implemented
        checks.redis = true;
      } catch (error: any) {
        fastify.log.error({
          msg: "Redis health check failed",
          error: error.message,
          timestamp: new Date().toISOString(),
        });
      }

      const isHealthy = checks.database; // Add more checks as needed

      if (!isHealthy) {
        return reply.code(503).send({
          success: false,
          status: "unhealthy",
          message: "One or more services are not healthy",
          checks,
          timestamp: new Date().toISOString(),
        });
      }

      return reply.send(
        successResponse(checks, "Detailed health check successful"),
      );
    },
  );

  // Readiness probe for Kubernetes/Docker
  fastify.get(
    "/health/ready",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      // Check if the application is ready to serve traffic
      try {
        // Basic readiness checks
        const isReady = fastify.prisma ? true : false;

        if (!isReady) {
          return reply.code(503).send({
            success: false,
            status: "not ready",
            message: "Application is not ready",
            timestamp: new Date().toISOString(),
          });
        }

        return reply.send(
          successResponse(
            {
              status: "ready",
              timestamp: new Date().toISOString(),
            },
            "Application is ready",
          ),
        );
      } catch (error: any) {
        return reply.code(503).send({
          success: false,
          status: "not ready",
          message: "Application readiness check failed",
          timestamp: new Date().toISOString(),
        });
      }
    },
  );

  // Liveness probe for Kubernetes/Docker
  fastify.get(
    "/health/live",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      // Simple liveness check - if we can respond, we're alive
      return reply.send(
        successResponse(
          {
            status: "alive",
            timestamp: new Date().toISOString(),
          },
          "Application is alive",
        ),
      );
    },
  );

  // Database connectivity check
  fastify.get(
    "/health/db",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      try {
        if (!fastify.prisma) {
          return reply.code(503).send({
            success: false,
            status: "unhealthy",
            message: "Database client not available",
            timestamp: new Date().toISOString(),
          });
        }

        // Test database connection
        await fastify.prisma.$queryRaw`SELECT 1`;

        // Get basic database info
        const dbInfo = {
          connection: "healthy",
          timestamp: new Date().toISOString(),
        };

        return reply.send(successResponse(dbInfo, "Database is healthy"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Database health check failed",
          error: error.message,
          timestamp: new Date().toISOString(),
        });

        return reply.code(503).send({
          success: false,
          status: "unhealthy",
          message: "Database connection failed",
          error: error.message,
          timestamp: new Date().toISOString(),
        });
      }
    },
  );
}
