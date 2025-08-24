import { FastifyInstance } from "fastify";
import fastifyHelmet from "@fastify/helmet";

/**
 * Helmet Security Headers Plugin
 * Configures security headers for the ReadEra API using Helmet
 *
 * @param fastify - Fastify instance
 */
export async function helmetPlugin(fastify: FastifyInstance): Promise<void> {
  // Configure Helmet with security best practices
  await fastify.register(fastifyHelmet, {
    // Content Security Policy
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", process.env.FRONTEND_URL || ""].filter(Boolean),
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },

    // Cross-Origin-Embedder-Policy
    crossOriginEmbedderPolicy: false, // Disabled for compatibility with some frontend features

    // Cross-Origin-Opener-Policy
    crossOriginOpenerPolicy: { policy: "same-origin" },

    // Cross-Origin-Resource-Policy
    crossOriginResourcePolicy: { policy: "same-origin" },

    // DNS Prefetch Control
    dnsPrefetchControl: { allow: false },

    // Frameguard (X-Frame-Options)
    frameguard: { action: "deny" },

    // Hide Powered By
    hidePoweredBy: true,

    // HSTS (HTTP Strict Transport Security)
    hsts: {
      maxAge: 31536000, // 1 year
      includeSubDomains: true,
      preload: true,
    },

    // IE No Open
    ieNoOpen: true,

    // No Sniff
    noSniff: true,

    // Origin Agent Cluster
    originAgentCluster: true,

    // Permitted Cross Domain Policies
    permittedCrossDomainPolicies: { permittedPolicies: "none" },

    // Referrer Policy
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },

    // XSS Filter
    xssFilter: true,

    // Custom headers - transform option removed as it's not supported in current Helmet version
  });

  fastify.log.info("Helmet security headers plugin registered successfully");
}
