import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";
import { ChapterProcessor } from "../services/chapterProcessor";

export async function chapterRoutes(fastify: FastifyInstance) {
  const chapterProcessor = new ChapterProcessor(fastify.prisma);

  // Get chapters for content
  fastify.get(
    "/content/:contentId",
    { preHandler: fastify.authenticateOptional },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };
        fastify.log.info(`[DEBUG] Get chapters request for contentId: ${contentId}, userId: ${request.user?.id}`);

        // First check if content exists and is accessible
        const content = await fastify.prisma.content.findUnique({
          where: { id: contentId },
          select: { id: true, status: true, authorId: true }
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Check access permissions
        const isOwner = request.user?.id === content.authorId;
        const isAdmin = request.user?.role === "ADMIN";

        if (content.status !== "PUBLISHED" && !isOwner && !isAdmin) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        const chapters = await fastify.prisma.chapter.findMany({
          where: { contentId },
          select: {
            id: true,
            title: true,
            slug: true,
            body: true,
            order: true,
            metadata: true,
            createdAt: true,
            updatedAt: true
          },
          orderBy: { order: 'asc' }
        });

        // Calculate reading time for each chapter
        const chaptersWithReadingTime = chapters.map(chapter => ({
          ...chapter,
          wordCount: chapter.body.split(/\s+/).length,
          readingTime: Math.ceil(chapter.body.split(/\s+/).length / 200)
        }));

        fastify.log.info(`[DEBUG] Found ${chapters.length} chapters for content ${contentId}`);
        return reply.send(successResponse(chaptersWithReadingTime, "Chapters retrieved successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Get chapters error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to retrieve chapters"));
      }
    }
  );

  // Get single chapter
  fastify.get(
    "/:id",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const chapter = await fastify.prisma.chapter.findUnique({
          where: { id },
          include: { content: true }
        });

        if (!chapter) {
          return reply.code(404).send(errorResponse("Chapter not found"));
        }

        return reply.send(successResponse(chapter, "Chapter retrieved successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Get chapter error",
          error: error.message,
          chapterId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to retrieve chapter"));
      }
    }
  );

  // Update chapter
  fastify.put(
    "/:id",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;

        const schema = z.object({
          title: z.string().min(1).max(255).optional(),
          body: z.string().optional(),
          metadata: z.record(z.any()).optional(),
        });

        const validation = schema.safeParse(body);
        if (!validation.success) {
          return reply.code(400).send(
            validationErrorResponse(
              validation.error.errors.map(
                (err) => `${err.path.join(".")}: ${err.message}`
              )
            )
          );
        }

        const { title, body: chapterBody, metadata } = validation.data;

        const chapter = await fastify.prisma.chapter.findUnique({
          where: { id },
          include: { content: true }
        });

        if (!chapter) {
          return reply.code(404).send(errorResponse("Chapter not found"));
        }

        // Check if user can edit this content
        if (chapter.content.authorId !== request.user!.id && request.user!.role !== 'ADMIN') {
          return reply.code(403).send(errorResponse("Not authorized to edit this chapter"));
        }

        const updatedChapter = await fastify.prisma.chapter.update({
          where: { id },
          data: {
            ...(title && { title }),
            ...(chapterBody && { body: chapterBody }),
            ...(metadata && { metadata }),
          },
        });

        return reply.send(successResponse(updatedChapter, "Chapter updated successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Update chapter error",
          error: error.message,
          chapterId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to update chapter"));
      }
    }
  );

  // Reorder chapters
  fastify.put(
    "/content/:contentId/reorder",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };
        const body = request.body as any;

        const schema = z.object({
          chapterIds: z.array(z.string()),
        });

        const validation = schema.safeParse(body);
        if (!validation.success) {
          return reply.code(400).send(
            validationErrorResponse(
              validation.error.errors.map(
                (err) => `${err.path.join(".")}: ${err.message}`
              )
            )
          );
        }

        const { chapterIds } = validation.data;

        // Check if user can edit this content
        const content = await fastify.prisma.content.findUnique({
          where: { id: contentId }
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (content.authorId !== request.user!.id && request.user!.role !== 'ADMIN') {
          return reply.code(403).send(errorResponse("Not authorized to reorder chapters"));
        }

        await chapterProcessor.updateChapterOrder(contentId, chapterIds);

        return reply.send(successResponse(null, "Chapters reordered successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Reorder chapters error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to reorder chapters"));
      }
    }
  );

  // Create new chapter
  fastify.post(
    "/content/:contentId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId } = request.params as { contentId: string };
        const body = request.body as any;

        const schema = z.object({
          title: z.string().min(1).max(255),
          body: z.string(),
          order: z.number().int().positive().optional(),
        });

        const validation = schema.safeParse(body);
        if (!validation.success) {
          return reply.code(400).send(
            validationErrorResponse(
              validation.error.errors.map(
                (err) => `${err.path.join(".")}: ${err.message}`
              )
            )
          );
        }

        const { title, body: chapterBody, order } = validation.data;

        // Check if user can edit this content
        const content = await fastify.prisma.content.findUnique({
          where: { id: contentId }
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (content.authorId !== request.user!.id && request.user!.role !== 'ADMIN') {
          return reply.code(403).send(errorResponse("Not authorized to create chapters"));
        }

        // Generate slug
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        // Get next order if not provided
        const nextOrder = order || (await fastify.prisma.chapter.count({
          where: { contentId }
        })) + 1;

        const chapter = await fastify.prisma.chapter.create({
          data: {
            contentId,
            title,
            slug,
            body: chapterBody,
            order: nextOrder,
          },
        });

        return reply.code(201).send(successResponse(chapter, "Chapter created successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Create chapter error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to create chapter"));
      }
    }
  );

  // Delete chapter
  fastify.delete(
    "/:id",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const chapter = await fastify.prisma.chapter.findUnique({
          where: { id },
          include: { content: true }
        });

        if (!chapter) {
          return reply.code(404).send(errorResponse("Chapter not found"));
        }

        // Check if user can delete this chapter
        if (chapter.content.authorId !== request.user!.id && request.user!.role !== 'ADMIN') {
          return reply.code(403).send(errorResponse("Not authorized to delete this chapter"));
        }

        await fastify.prisma.chapter.delete({
          where: { id }
        });

        return reply.send(successResponse(null, "Chapter deleted successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Delete chapter error",
          error: error.message,
          chapterId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to delete chapter"));
      }
    }
  );
}