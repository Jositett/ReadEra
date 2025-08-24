import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import jwt from "jsonwebtoken";

// Extend FastifyRequest interface to include user
declare module "fastify" {
  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      role?: string;
      [key: string]: any;
    };
  }
}

/**
 * JWT Authentication Plugin
 * Handles JWT token validation and user authentication
 *
 * @param fastify - Fastify instance
 * @param options - Plugin options
 */
export async function authPlugin(fastify: FastifyInstance): Promise<void> {
  // JWT configuration
  const jwtSecret = process.env.JWT_SECRET || "your-secret-key";
  const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1h";

  // Decorate request with user property
  fastify.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      try {
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
          return reply.code(401).send({
            statusCode: 401,
            error: "Unauthorized",
            message: "Missing or invalid authorization header",
            timestamp: new Date().toISOString(),
          });
        }

        const token = authHeader.substring(7); // Remove 'Bearer ' prefix

        // Verify JWT token
        const decoded = jwt.verify(token, jwtSecret) as {
          id: string;
          email: string;
          role?: string;
          [key: string]: any;
        };
        request.user = decoded;
      } catch (err) {
        return reply.code(401).send({
          statusCode: 401,
          error: "Unauthorized",
          message: "Invalid or expired token",
          timestamp: new Date().toISOString(),
        });
      }
    },
  );

  // Decorate request with optional authentication
  fastify.decorate(
    "authenticateOptional",
    async (request: FastifyRequest): Promise<void> => {
      try {
        const authHeader = request.headers.authorization;

        if (authHeader && authHeader.startsWith("Bearer ")) {
          const token = authHeader.substring(7); // Remove 'Bearer ' prefix
          const decoded = jwt.verify(token, jwtSecret) as {
            id: string;
            email: string;
            role?: string;
            [key: string]: any;
          };
          request.user = decoded;
        } else {
          request.user = undefined;
        }
      } catch (err) {
        // Don't throw error for optional authentication
        request.user = undefined;
      }
    },
  );

  // Add user to request after JWT verification
  fastify.addHook("onRequest", async (request): Promise<void> => {
    try {
      const authHeader = request.headers.authorization;

      if (authHeader && authHeader.startsWith("Bearer ")) {
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        const decoded = jwt.verify(token, jwtSecret) as {
          id: string;
          email: string;
          role?: string;
          [key: string]: any;
        };
        request.user = decoded;

        // User data will be available in request.user
        fastify.log.info({
          msg: "User authenticated",
          userId: request.user?.id,
          url: request.url,
          timestamp: new Date().toISOString(),
        });
      } else {
        request.user = undefined;
      }
    } catch (err) {
      // Token is invalid or missing, continue without user
      request.user = undefined;
    }
  });

  // Add JWT signing utility
  fastify.decorate("jwt", {
    sign: (payload: {
      id: string;
      email: string;
      role?: string;
      [key: string]: any;
    }): string => {
      return jwt.sign(payload, jwtSecret, {
        expiresIn: jwtExpiresIn,
      } as jwt.SignOptions);
    },
  });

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
