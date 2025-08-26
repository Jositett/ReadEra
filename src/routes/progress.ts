import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";

const updateProgressSchema = z.object({
  progress: z.number().min(0).max(100),
  position: z.string().optional(),
  timeSpent: z.number().min(0).optional(),
});

const progressQuerySchema = z.object({
  contentId: z.string().optional(),
  userId: z.string().optional(),
  page: z.string().transform(Number).optional().default("1"),
  limit: z.string().transform(Number).optional().default("10"),
});

export async function progressRoutes(fastify: FastifyInstance) {
  // Update reading progress (requires authentication)
  fastify.post(
    "/:contentId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };
        const body = request.body as any;
        const validation = updateProgressSchema.safeParse(body);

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

        const { progress, position, timeSpent } = validation.data;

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

        // Upsert reading progress
        const readingProgress = await fastify.prisma.readingProgress.upsert({
          where: {
            userId_contentId: {
              userId: request.user.id,
              contentId,
            },
          },
          update: {
            progress,
            position,
            timeSpent: timeSpent ? { increment: timeSpent } : undefined,
          },
          create: {
            userId: request.user.id,
            contentId,
            progress,
            position,
            timeSpent: timeSpent || 0,
          },
          select: {
            id: true,
            progress: true,
            position: true,
            timeSpent: true,
            updatedAt: true,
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
          msg: "Reading progress updated",
          contentId,
          userId: request.user.id,
          progress,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          progress: readingProgress,
          message: "Progress updated successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Update progress error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update progress"));
      }
    },
  );

  // Get reading progress for content (requires authentication)
  fastify.get(
    "/:contentId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const progress = await fastify.prisma.readingProgress.findUnique({
          where: {
            userId_contentId: {
              userId: request.user.id,
              contentId,
            },
          },
          select: {
            id: true,
            progress: true,
            position: true,
            timeSpent: true,
            updatedAt: true,
            content: {
              select: {
                id: true,
                title: true,
                slug: true,
                estimatedTime: true,
              },
            },
          },
        });

        // Return default progress if not found
        const progressData = progress || {
          progress: 0,
          position: null,
          timeSpent: 0,
          content: null
        };

        return reply.send({
          success: true,
          progress: progressData,
          message: "Progress retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get progress error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve progress"));
      }
    },
  );

  // Get reading statistics (requires authentication)
  fastify.get(
    "/stats",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const progressList = await fastify.prisma.readingProgress.findMany({
          where: { userId: request.user.id },
          select: {
            progress: true,
            timeSpent: true,
          },
        });

        const totalTimeSpent = progressList.reduce((sum, p) => sum + p.timeSpent, 0);
        const completedContent = progressList.filter(p => p.progress >= 100).length;
        const inProgressContent = progressList.filter(p => p.progress > 0 && p.progress < 100).length;

        const stats = {
          totalTimeSpent,
          completedContent,
          inProgressContent,
          totalContent: progressList.length
        };

        return reply.send({
          success: true,
          stats,
          message: "Reading statistics retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get reading stats error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve statistics"));
      }
    },
  );

  // Get all reading progress for user (requires authentication)
  fastify.get(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const query = request.query as any;
        const validation = progressQuerySchema.safeParse(query);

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

        const { page = 1, limit = 10 } = validation.data;
        const skip = (page - 1) * limit;

        if (!request.user) {
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const [progressList, total] = await Promise.all([
          fastify.prisma.readingProgress.findMany({
            where: { userId: request.user.id },
            select: {
              id: true,
              progress: true,
              position: true,
              timeSpent: true,
              updatedAt: true,
              content: {
                select: {
                  id: true,
                  title: true,
                  slug: true,
                  coverImage: true,
                  estimatedTime: true,
                  contentType: true,
                  author: {
                    select: {
                      id: true,
                      username: true,
                    },
                  },
                },
              },
            },
            skip,
            take: limit,
            orderBy: { updatedAt: "desc" },
          }),
          fastify.prisma.readingProgress.count({
            where: { userId: request.user.id },
          }),
        ]);

        const totalPages = Math.ceil(total / limit);

        return reply.send(
          successResponse(
            {
              progress: progressList,
              pagination: {
                page,
                limit,
                total,
                totalPages,
                hasNext: page < totalPages,
                hasPrev: page > 1,
              },
            },
            "Progress list retrieved successfully",
          ),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Get progress list error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve progress list"));
      }
    },
  );

  // Delete reading progress (requires authentication)
  fastify.delete(
    "/:contentId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };

        const existingProgress =
          await fastify.prisma.readingProgress.findUnique({
            where: {
              userId_contentId: {
                userId: request.user!.id,
                contentId,
              },
            },
          });

        if (!existingProgress) {
          return reply.code(404).send(errorResponse("Progress not found"));
        }

        await fastify.prisma.readingProgress.delete({
          where: {
            userId_contentId: {
              userId: request.user!.id,
              contentId,
            },
          },
        });

        fastify.log.info({
          msg: "Reading progress deleted",
          contentId,
          userId: request.user.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(null, "Progress deleted successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Delete progress error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to delete progress"));
      }
    },
  );
}
