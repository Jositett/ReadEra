import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { successResponse } from "../utils/response";
import packageJson from "../../package.json";

/**
 * API Information Routes
 * Provides endpoints for API discovery and documentation
 */
export async function apiRoutes(fastify: FastifyInstance) {
  // API info endpoint
  fastify.get("/api", async (_request: FastifyRequest, reply: FastifyReply) => {
    const apiInfo = {
      name: packageJson.name,
      version: packageJson.version,
      description: packageJson.description,
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
      endpoints: {
        health: "/health",
        healthDetailed: "/health/detailed",
        healthReady: "/health/ready",
        healthLive: "/health/live",
        healthDb: "/health/db",
        auth: {
          register: "POST /auth/register",
          login: "POST /auth/login",
          logout: "POST /auth/logout",
          refresh: "POST /auth/refresh",
          changePassword: "POST /auth/change-password",
          profile: "GET /auth/me",
        },
        api: "GET /",
        apiVersion: "GET /v1",
        apiDocs: "GET /docs",
      },
    };

    return reply.send(
      successResponse(apiInfo, "API information retrieved successfully"),
    );
  });

  // Version-specific API info
  fastify.get("/v1", async (_request: FastifyRequest, reply: FastifyReply) => {
    const apiV1Info = {
      version: "v1",
      status: "stable",
      releaseDate: "2024-01-01",
      documentation: "/docs/v1",
      endpoints: {
        auth: "/auth",
        users: "/users",
        content: "/content",
        health: "/health",
      },
      features: [
        "User authentication and authorization",
        "JWT token management",
        "User profile management",
        "Content management",
        "Health monitoring",
        "Rate limiting",
        "Input validation",
        "Error handling",
      ],
      changelog: [
        {
          version: "v1.0.0",
          date: "2024-01-01",
          changes: [
            "Initial API release",
            "User authentication system",
            "Basic user management",
            "Health check endpoints",
          ],
        },
      ],
      timestamp: new Date().toISOString(),
    };

    return reply.send(
      successResponse(apiV1Info, "API v1 information retrieved successfully"),
    );
  });

  // API documentation endpoint (placeholder for future Swagger/OpenAPI integration)
  fastify.get(
    "/docs",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const docsInfo = {
        title: "ReadEra API Documentation",
        version: packageJson.version,
        description: "Complete API documentation for ReadEra platform",
        endpoints: {
          swagger: "/docs/swagger",
          redoc: "/docs/redoc",
          openapi: "/docs/openapi.json",
        },
        authentication: {
          type: "JWT Bearer Token",
          header: "Authorization: Bearer <token>",
          refresh: "POST /auth/refresh",
        },
        baseUrl: process.env.API_BASE_URL || "http://localhost:4000",
        contact: {
          name: "ReadEra Team",
          email: "support@readera.com",
          url: "https://readera.com",
        },
        license: {
          name: packageJson.license,
          url: "https://opensource.org/licenses/MIT",
        },
        timestamp: new Date().toISOString(),
      };

      return reply.send(
        successResponse(docsInfo, "API documentation information"),
      );
    },
  );

  // OpenAPI/Swagger spec endpoint (placeholder)
  fastify.get(
    "/docs/openapi.json",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const openapiSpec = {
        openapi: "3.0.3",
        info: {
          title: "ReadEra API",
          version: packageJson.version,
          description: packageJson.description,
          contact: {
            name: "ReadEra Team",
            email: "support@readera.com",
          },
          license: {
            name: packageJson.license,
          },
        },
        servers: [
          {
            url: process.env.API_BASE_URL || "http://localhost:4000",
            description: "Development server",
          },
          {
            url: process.env.PRODUCTION_API_URL || "https://api.readera.com",
            description: "Production server",
          },
        ],
        security: [
          {
            bearerAuth: [],
          },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: "http",
              scheme: "bearer",
              bearerFormat: "JWT",
            },
          },
          schemas: {
            Error: {
              type: "object",
              properties: {
                success: { type: "boolean", example: false },
                message: { type: "string" },
                errors: {
                  type: "array",
                  items: { type: "string" },
                },
                meta: {
                  type: "object",
                  properties: {
                    timestamp: { type: "string", format: "date-time" },
                    requestId: { type: "string" },
                  },
                },
              },
            },
            Success: {
              type: "object",
              properties: {
                success: { type: "boolean", example: true },
                data: { type: "object" },
                message: { type: "string" },
                meta: {
                  type: "object",
                  properties: {
                    timestamp: { type: "string", format: "date-time" },
                    requestId: { type: "string" },
                  },
                },
              },
            },
          },
        },
        paths: {
          "/health": {
            get: {
              summary: "Health Check",
              description: "Check if the API is healthy",
              responses: {
                "200": {
                  description: "API is healthy",
                  content: {
                    "application/json": {
                      schema: { $ref: "#/components/schemas/Success" },
                    },
                  },
                },
              },
            },
          },
        },
        timestamp: new Date().toISOString(),
      };

      return reply.send(openapiSpec);
    },
  );

  // API capabilities endpoint
  fastify.get(
    "/capabilities",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const capabilities = {
        authentication: {
          jwt: true,
          refreshTokens: true,
          passwordReset: false, // Future feature
          socialLogin: false, // Future feature
        },
        features: {
          realTime: false, // Future with WebSocket
          offline: false, // Future feature
          pwa: false, // Future feature
          multiDevice: false, // Future feature
        },
        limits: {
          rateLimit: {
            maxRequests: parseInt(process.env.RATE_LIMIT_MAX || "100"),
            windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || "900000"),
          },
          fileUpload: {
            maxSize: "10MB", // Configurable
            allowedTypes: ["epub", "pdf", "txt"],
          },
          content: {
            maxLength: "50MB", // Configurable
            supportedFormats: ["epub", "pdf", "txt", "html"],
          },
        },
        supported: {
          formats: ["epub", "pdf", "txt", "html"],
          languages: ["en", "es", "fr", "de"], // Future i18n
          themes: ["light", "dark", "auto"],
        },
        timestamp: new Date().toISOString(),
      };

      return reply.send(
        successResponse(
          capabilities,
          "API capabilities retrieved successfully",
        ),
      );
    },
  );
}
