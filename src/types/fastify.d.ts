
// Fastify type declarations
import { FastifyRequest, FastifyReply } from "fastify";

declare module "fastify" {
  interface FastifyInstance {
    prisma: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
     requireRole: (roles: string[]) => (
       request: FastifyRequest,
       reply: FastifyReply,
     ) => Promise<void>;
    authenticateOptional: (
      request: FastifyRequest,
    ) => Promise<void>;
  }

  interface FastifyRequest {
    user?: {
      id: string;
      email: string;
      role?: string;
      [key: string]: unknown;
    };
  }
}
