/// <reference path="../types/fastify.d.ts" />
import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import fp from "fastify-plugin";

/**
 * JWT Authentication Plugin
 * Handles JWT token validation and user authentication
 *
 * @param fastify - Fastify instance
 * @param options - Plugin options
 */
export async function authPlugin(fastify: FastifyInstance): Promise<void> {

  // Decorate request with user property
  fastify.log.info("🔧 Registering authenticate decorator...");

  const authenticateHandler = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      try {
        fastify.log.info({
          msg: "🔐 AUTH MIDDLEWARE START",
          url: request.url,
          method: request.method,
          timestamp: new Date().toISOString(),
        });

        const authHeader = request.headers.authorization;

        fastify.log.info({
          msg: "Auth header check",
          url: request.url,
          hasAuthHeader: !!authHeader,
          authHeaderValue: authHeader ? authHeader.substring(0, 20) + '...' : 'none',
          authHeaderPrefix: authHeader?.startsWith("Bearer "),
          timestamp: new Date().toISOString(),
        });

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          fastify.log.warn({
            msg: "Missing or invalid authorization header",
            url: request.url,
            authHeader: authHeader ? "present but invalid" : "missing",
            timestamp: new Date().toISOString(),
          });
          return reply.code(401).send({
            statusCode: 401,
            error: "Unauthorized",
            message: "Missing or invalid authorization header",
            timestamp: new Date().toISOString(),
          });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        if (!token) {
          fastify.log.warn({
            msg: "Empty token after Bearer prefix",
            url: request.url,
            timestamp: new Date().toISOString(),
          });
          return reply.code(401).send({
            statusCode: 401,
            error: "Unauthorized",
            message: "Empty authentication token",
            timestamp: new Date().toISOString(),
          });
        }

        fastify.log.info({
          msg: "Attempting to verify JWT token",
          tokenLength: token.length,
          tokenPrefix: token.substring(0, 20) + '...',
          url: request.url,
          timestamp: new Date().toISOString(),
        });

        // Verify JWT token using custom JWT utility
        const { verifyToken } = await import("../utils/jwt");
        const decoded = verifyToken(token) as {
          id: string;
          email: string;
          role?: string;
          [key: string]: any;
        };

        fastify.log.info({
          msg: "JWT token verified successfully",
          decodedUserId: decoded.id,
          decodedEmail: decoded.email,
          url: request.url,
          timestamp: new Date().toISOString(),
        });

        if (!decoded || !decoded.id) {
          fastify.log.error({
            msg: "JWT decoded but missing user ID",
            decoded: decoded,
            url: request.url,
            timestamp: new Date().toISOString(),
          });
          return reply.code(401).send({
            statusCode: 401,
            error: "Unauthorized",
            message: "Invalid token payload",
            timestamp: new Date().toISOString(),
          });
        }

        request.user = decoded;

        fastify.log.info({
          msg: "User authenticated successfully",
          userId: request.user.id,
          userEmail: request.user.email,
          userRole: request.user.role,
          url: request.url,
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        fastify.log.error({
          msg: "JWT verification failed",
          error: err instanceof Error ? err.message : String(err),
          errorName: err instanceof Error ? err.name : 'Unknown',
          url: request.url,
          timestamp: new Date().toISOString(),
        });
        return reply.code(401).send({
          statusCode: 401,
          error: "Unauthorized",
          message: "Invalid or expired token",
          timestamp: new Date().toISOString(),
        });
      }
    };
  // Register the authenticate decorator
  fastify.decorate("authenticate", authenticateHandler);

  // Decorate request with optional authentication
  fastify.decorate(
    "authenticateOptional",
    async (request: FastifyRequest): Promise<void> => {
      try {
        const authHeader = request.headers.authorization;

        if (authHeader && authHeader.startsWith("Bearer ")) {
          const token = authHeader.substring(7); // Remove 'Bearer ' prefix
          const { verifyToken } = await import("../utils/jwt");
          const decoded = verifyToken(token) as {
            id: string;
            email: string;
            role?: string;
            [key: string]: any;
          };
          request.user = decoded;
        } else {
          request.user = undefined;
        }
      } catch {
        // Don't throw error for optional authentication
        request.user = undefined;
      }
    },
  );

  // JWT is now available via @fastify/jwt plugin

  fastify.log.info("JWT authentication plugin registered successfully");
}

/**
 * Check if user has required role
 */
export function checkRole(allowedRoles: string[]) {
  return async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    if (!request.user) {
      return reply.code(401).send({
        statusCode: 401,
        error: "Unauthorized",
        message: "Authentication required",
        timestamp: new Date().toISOString(),
      });
    }

    const userRole = request.user.role || "USER";
    if (!allowedRoles.includes(userRole)) {
      return reply.code(403).send({
        statusCode: 403,
        error: "Forbidden",
        message: "Insufficient permissions",
        timestamp: new Date().toISOString(),
      });
    }
  };
}

/**
 * Check if user owns the resource or has admin role
 */
export function checkOwnershipOrAdmin(resourceUserId: string) {
  return async (
    request: FastifyRequest,
    reply: FastifyReply,
  ): Promise<void> => {
    if (!request.user) {
      return reply.code(401).send({
        statusCode: 401,
        error: "Unauthorized",
        message: "Authentication required",
        timestamp: new Date().toISOString(),
      });
    }

    const userId = request.user.id;
    const userRole = request.user.role || "USER";

    if (userRole === "ADMIN" || userId === resourceUserId) {
      return; // Allow access
    }

    return reply.code(403).send({
      statusCode: 403,
      error: "Forbidden",
      message: "Access denied",
      timestamp: new Date().toISOString(),
    });
  };
}

// Export plugin wrapped with fastify-plugin so decorations are available across encapsulation boundaries
export default fp(authPlugin, { name: "auth-plugin" });
