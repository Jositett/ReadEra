import { FastifyInstance } from "fastify";

/**
 * Comprehensive Error Handling Plugin
 * Provides centralized error handling with proper logging and response formatting
 *
 * @param fastify - Fastify instance
 * @param options - Plugin options
 */
export async function errorHandlerPlugin(
  fastify: FastifyInstance,
) {
  // Custom error handler
  fastify.setErrorHandler(async (error, request, reply) => {
    // Log the error with context
    fastify.log.error({
      error: error.message,
      stack: error.stack,
      url: request.url,
      method: request.method,
      ip: request.ip,
      userId: (request as { user?: { id: string } }).user?.id,
      userAgent: request.headers["user-agent"],
      timestamp: new Date().toISOString(),
    });

    // Handle different types of errors
    let statusCode = error.statusCode || 500;
    let message = error.message || "Internal Server Error";

    // Handle Zod validation errors
    if (error.name === "ZodError") {
      statusCode = 400;
      message = "Validation Error";
      const validationErrors = (error as { errors?: Array<{ path?: string[]; message: string; code: string }> }).errors?.map((err) => ({
        field: err.path?.join("."),
        message: err.message,
        code: err.code,
      }));

      return reply.status(statusCode).send({
        statusCode,
        error: "Bad Request",
        message,
        validationErrors,
        timestamp: new Date().toISOString(),
      });
    }

    // Handle Prisma errors
    if (error.code?.startsWith("P")) {
      switch (error.code) {
        case "P2002":
          statusCode = 409;
          message = "Resource already exists";
          break;
        case "P2025":
          statusCode = 404;
          message = "Resource not found";
          break;
        case "P2003":
          statusCode = 400;
          message = "Invalid reference";
          break;
        default:
          statusCode = 500;
          message = "Database Error";
      }
    }

    // Handle JWT errors
    if (error.name === "JsonWebTokenError") {
      statusCode = 401;
      message = "Invalid token";
    } else if (error.name === "TokenExpiredError") {
      statusCode = 401;
      message = "Token expired";
    }

    // Handle authentication errors
    if (
      error.message?.includes("Unauthorized") ||
      error.message?.includes("Invalid credentials")
    ) {
      statusCode = 401;
      message = "Unauthorized";
    }

    // Handle rate limiting errors (already handled by rate limit plugin)
    if (statusCode === 429) {
      return reply.status(statusCode).send(error);
    }

    // Handle file upload errors
    if (error.code === "FST_REQ_FILE_TOO_LARGE") {
      statusCode = 413;
      message = "File too large";
    }

    // Generic error response
    const response: Record<string, unknown> = {
      statusCode,
      error: getErrorType(statusCode),
      message,
      timestamp: new Date().toISOString(),
    };

    // Add request ID for debugging
    if (request.id) {
      response.requestId = request.id;
    }

    // Add additional error details in development
    if (process.env.NODE_ENV === "development") {
      response.stack = error.stack;
      response.details = error;
    }

    reply.status(statusCode).send(response);
  });

  // Handle 404 errors
  fastify.setNotFoundHandler(async (request, reply) => {
    fastify.log.warn({
      msg: "Route not found",
      url: request.url,
      method: request.method,
      ip: request.ip,
      userAgent: request.headers["user-agent"],
      timestamp: new Date().toISOString(),
    });

    reply.status(404).send({
      statusCode: 404,
      error: "Not Found",
      message: `Route ${request.method}:${request.url} not found`,
      timestamp: new Date().toISOString(),
    });
  });

  // Handle unhandled promise rejections
  process.on("unhandledRejection", (reason, promise) => {
    fastify.log.error({
      msg: "Unhandled Rejection",
      reason: reason,
      promise: promise,
      timestamp: new Date().toISOString(),
    });
  });

  // Handle uncaught exceptions
  process.on("uncaughtException", (error) => {
    fastify.log.error({
      msg: "Uncaught Exception",
      error: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
    });

    // Gracefully shutdown the server
    process.exit(1);
  });

  fastify.log.info("Error handling plugin registered successfully");
}

/**
 * Get human-readable error type from status code
 */
function getErrorType(statusCode: number): string {
  const errorTypes: { [key: number]: string } = {
    400: "Bad Request",
    401: "Unauthorized",
    403: "Forbidden",
    404: "Not Found",
    409: "Conflict",
    413: "Payload Too Large",
    415: "Unsupported Media Type",
    422: "Unprocessable Entity",
    429: "Too Many Requests",
    500: "Internal Server Error",
    502: "Bad Gateway",
    503: "Service Unavailable",
    504: "Gateway Timeout",
  };

  return errorTypes[statusCode] || "Internal Server Error";
}
