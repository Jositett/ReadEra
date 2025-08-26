import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";

const createHighlightSchema = z.object({
  contentId: z.string(),
  text: z.string().min(1).max(1000),
  color: z.string().default("yellow"),
  position: z.record(z.unknown()),
  note: z.string().max(500).optional(),
});

const updateHighlightSchema = z.object({
  text: z.string().min(1).max(1000).optional(),
  color: z.string().optional(),
  position: z.record(z.unknown()).optional(),
  note: z.string().max(500).optional(),
});

const highlightQuerySchema = z.object({
  contentId: z.string().optional(),
  page: z.string().transform(Number).optional().default("1"),
  limit: z.string().transform(Number).optional().default("10"),
  color: z.string().optional(),
});

export async function highlightRoutes(fastify: FastifyInstance) {
  // Create highlight (requires authentication)
  fastify.post(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as Record<string, unknown>;
        const validation = createHighlightSchema.safeParse(body);

        if (!validation.success) {
          return reply
            .code(400)
            .send(
              validationErrorResponse(
                validation.error.errors.map(
                  (err) => `${err.path.join(".")}: ${err.message}`,
                ),
              ),
            );
        }

        const { contentId, text, color, position, note } = validation.data;

        // Check if content exists
        const content = await fastify.prisma.content.findUnique({
          where: { id: contentId },
          select: { id: true, title: true },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const highlight = await fastify.prisma.highlight.create({
          data: {
            userId: request.user.id,
            contentId,
            text,
            color,
            position,
            note,
          },
          select: {
            id: true,
            text: true,
            color: true,
            position: true,
            note: true,
            createdAt: true,
            content: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        });

        fastify.log.info({
          msg: "Highlight created",
          highlightId: highlight.id,
          contentId,
          userId: request.user.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(201)
          .send(successResponse(highlight, "Highlight created successfully"));
      } catch (error) {
        fastify.log.error({ msg: "Create highlight error", error: error instanceof Error ? error.message : String(error) });

        return reply
          .code(500)
          .send(errorResponse("Failed to create highlight"));
      }
    },
  );

  // Get highlights (requires authentication)
  fastify.get(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const query = request.query as Record<string, unknown>;
        const validation = highlightQuerySchema.safeParse(query);

        if (!validation.success) {
          return reply
            .code(400)
            .send(
              validationErrorResponse(
                validation.error.errors.map(
                  (err) => `${err.path.join(".")}: ${err.message}`,
                ),
              ),
            );
        }

        const { contentId, page = 1, limit = 10, color } = validation.data;
        const skip = (page - 1) * limit;

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const where: Record<string, unknown> = { userId: request.user.id };
        if (contentId) where.contentId = contentId;
        if (color) where.color = color;

        const [highlights, total] = await Promise.all([
          fastify.prisma.highlight.findMany({
            where,
            select: {
              id: true,
              text: true,
              color: true,
              position: true,
              note: true,
              createdAt: true,
              content: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  coverImage: true,
                },
              },
            },
            skip,
            take: limit,
            orderBy: { createdAt: "desc" },
          }),
          fastify.prisma.highlight.count({ where }),
        ]);

        const totalPages = Math.ceil(total / limit);

        return reply.send(
          successResponse(
            {
              highlights,
              pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
              },
            },
            "Highlights retrieved successfully",
          ),
        );
      } catch (error) {
        fastify.log.error({ msg: "Get highlights error", error: error instanceof Error ? error.message : String(error) });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve highlights"));
      }
    },
  );

  // Get highlight by ID (requires authentication and ownership)
  fastify.get(
    "/:highlightId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { highlightId } = request.params as { highlightId: string };

        const highlight = await fastify.prisma.highlight.findUnique({
          where: { id: highlightId },
          select: {
            id: true,
            text: true,
            color: true,
            position: true,
            note: true,
            createdAt: true,
            userId: true,
            content: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        });

        if (!highlight) {
          return reply.code(404).send(errorResponse("Highlight not found"));
        }

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        // Check ownership
        if (highlight.userId !== request.user.id) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to view this highlight"));
        }

        return reply.send(
          successResponse(highlight, "Highlight retrieved successfully"),
        );
      } catch (error) {
        fastify.log.error({ msg: "Get highlight error", error: error instanceof Error ? error.message : String(error) });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve highlight"));
      }
    },
  );

  // Update highlight (requires authentication and ownership)
  fastify.put(
    "/:highlightId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { highlightId } = request.params as { highlightId: string };
        const body = request.body as Record<string, unknown>;
        const validation = updateHighlightSchema.safeParse(body);

        if (!validation.success) {
          return reply
            .code(400)
            .send(
              validationErrorResponse(
                validation.error.errors.map(
                  (err) => `${err.path.join(".")}: ${err.message}`,
                ),
              ),
            );
        }

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        // Check if highlight exists and user owns it
        const existingHighlight = await fastify.prisma.highlight.findUnique({
          where: { id: highlightId },
          select: { id: true, userId: true },
        });

        if (!existingHighlight) {
          return reply.code(404).send(errorResponse("Highlight not found"));
        }

        if (existingHighlight.userId !== request.user.id) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to update this highlight"));
        }

        const updatedHighlight = await fastify.prisma.highlight.update({
          where: { id: highlightId },
          data: validation.data,
          select: {
            id: true,
            text: true,
            color: true,
            position: true,
            note: true,
            createdAt: true,
            content: {
              select: {
                id: true,
                title: true,
                slug: true,
              },
            },
          },
        });

        fastify.log.info({
          msg: "Highlight updated",
          highlightId,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(updatedHighlight, "Highlight updated successfully"),
        );
      } catch (error) {
        fastify.log.error({
          msg: "Update highlight error",
          error: error instanceof Error ? error.message : String(error),
          highlightId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to update highlight"));
      }
    },
  );

  // Delete highlight (requires authentication and ownership)
  fastify.delete(
    "/:highlightId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { highlightId } = request.params as { highlightId: string };

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        // Check if highlight exists and user owns it
        const existingHighlight = await fastify.prisma.highlight.findUnique({
          where: { id: highlightId },
          select: { id: true, userId: true, text: true },
        });

        if (!existingHighlight) {
          return reply.code(404).send(errorResponse("Highlight not found"));
        }

        if (existingHighlight.userId !== request.user.id) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to delete this highlight"));
        }

        await fastify.prisma.highlight.delete({
          where: { id: highlightId },
        });

        fastify.log.info({
          msg: "Highlight deleted",
          highlightId,
          text: existingHighlight.text.substring(0, 50),
          userId: request.user.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(null, "Highlight deleted successfully"),
        );
      } catch (error) {
        fastify.log.error({ msg: "Delete highlight error", error: error instanceof Error ? error.message : String(error) });

        return reply
          .code(500)
          .send(errorResponse("Failed to delete highlight"));
      }
    },
  );

  // Get highlights for specific content (public for content owner/admin)
  fastify.get(
    "/content/:contentId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };

        // Check if content exists
        const content = await fastify.prisma.content.findUnique({
          where: { id: contentId },
          select: { id: true, authorId: true, status: true },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Only show highlights for published content or if user is the author
        const isAuthor = request.user?.id === content.authorId;
        const isAdmin = request.user?.role === "ADMIN";

        if (content.status !== "PUBLISHED" && !isAuthor && !isAdmin) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        const highlights = await fastify.prisma.highlight.findMany({
          where: { contentId },
          select: {
            id: true,
            text: true,
            color: true,
            position: true,
            note: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        });

        return reply.send(
          successResponse(
            highlights,
            "Content highlights retrieved successfully",
          ),
        );
      } catch (error) {
        fastify.log.error({
          msg: "Get content highlights error",
          error: error instanceof Error ? error.message : String(error),
          contentId: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve content highlights"));
      }
    },
  );
}
