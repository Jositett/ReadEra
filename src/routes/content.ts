import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";

// Validation schemas
const createContentSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  content: z.string().min(1),
  contentType: z.enum(["BOOK", "ARTICLE", "NEWSLETTER"]),
  tier: z.enum(["FREE", "PREMIUM", "PRO"]).default("FREE"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  coverImage: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

const updateContentSchema = createContentSchema.partial();

const contentQuerySchema = z.object({
  page: z.string().transform(Number).optional().default("1"),
  limit: z.string().transform(Number).optional().default("10"),
  search: z.string().optional(),
  contentType: z.enum(["BOOK", "ARTICLE", "NEWSLETTER"]).optional(),
  tier: z.enum(["FREE", "PREMIUM", "PRO"]).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).optional(),
  authorId: z.string().optional(),
});

const chapterBatchSchema = z.object({
  chapters: z.array(z.object({
    id: z.string().optional(),
    title: z.string().min(1),
    body: z.string(),
    order: z.number().int().positive(),
    metadata: z.record(z.any()).optional()
  }))
});

// Helper functions
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function calculateReadingTime(text: string): number {
  return Math.ceil(text.split(/\s+/).filter(word => word.length > 0).length / 200);
}

function checkPermission(userId: string, userRole: string, authorId: string): boolean {
  return userId === authorId || userRole === "ADMIN";
}

export async function contentRoutes(fastify: FastifyInstance) {
  // Create content (requires authentication)
  fastify.post(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as any;
        const validation = createContentSchema.safeParse(body);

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

        const {
          title,
          description,
          content,
          contentType,
          tier,
          status,
          coverImage,
          metadata,
        } = validation.data;

        const slug = generateSlug(title);

        // Check if slug already exists
        const existingContent = await fastify.prisma.content.findUnique({
          where: { slug },
        });

        if (existingContent) {
          return reply
            .code(409)
            .send(errorResponse("Content with this title already exists"));
        }

        const newContent = await fastify.prisma.content.create({
          data: {
            title,
            slug,
            description,
            content,
            contentType,
            tier,
            status,
            coverImage,
            metadata: metadata || {},
            authorId: request.user!.id,
            estimatedTime: calculateReadingTime(content),
          },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            estimatedTime: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
        });

        fastify.log.info({
          msg: "Content created successfully",
          contentId: newContent.id,
          authorId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(201)
          .send({
            success: true,
            content: newContent,
            message: "Content created successfully"
          });
      } catch (error: any) {
        fastify.log.error({
          msg: "Create content error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to create content"));
      }
    },
  );

  // Get all content (public with filters)
  fastify.get("/", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = request.query as any;
      const validation = contentQuerySchema.safeParse(query);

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

      const {
        page = 1,
        limit = 10,
        search,
        contentType,
        tier,
        status,
        authorId,
      } = validation.data;
      const skip = (page - 1) * limit;

      const where: any = {};

      // Show all content for authenticated users, only published for non-authenticated
      if (!request.user) {
        where.status = "PUBLISHED";
      } else if (status) {
        where.status = status;
      }

      if (contentType) where.contentType = contentType;
      if (tier) where.tier = tier;
      if (authorId) where.authorId = authorId;

      if (search) {
        where.OR = [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } },
        ];
      }

      const [content, total] = await Promise.all([
        fastify.prisma.content.findMany({
          where,
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            estimatedTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                highlights: true,
                progress: true,
              },
            },
          },
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
        }),
        fastify.prisma.content.count({ where }),
      ]);

      const totalPages = Math.ceil(total / limit);

      return reply.send({
        success: true,
        content,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
        message: "Content retrieved successfully"
      });
    } catch (error: any) {
      fastify.log.error({
        msg: "Get content error",
        error: error.message,
        timestamp: new Date().toISOString(),
      });

      return reply.code(500).send(errorResponse("Failed to retrieve content"));
    }
  });

  // Get content by ID
  fastify.get(
    "/id/:id",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const content = await fastify.prisma.content.findUnique({
          where: { id },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            content: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            metadata: true,
            estimatedTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                highlights: true,
                progress: true,
              },
            },
          },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Check access permissions
        if (content.status !== "PUBLISHED" && 
            !checkPermission(request.user?.id || '', request.user?.role || '', content.author.id)) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        // Increment view count
        await fastify.prisma.content.update({
          where: { id: content.id },
          data: { viewCount: { increment: 1 } },
        });

        return reply.send({
          success: true,
          content,
          message: "Content retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get content by ID error",
          error: error.message,
          id: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve content"));
      }
    },
  );

  // Get content by slug
  fastify.get(
    "/:slug",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { slug } = request.params as { slug: string };

        const content = await fastify.prisma.content.findUnique({
          where: { slug },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            content: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            metadata: true,
            estimatedTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                highlights: true,
                progress: true,
              },
            },
          },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Check access permissions
        if (content.status !== "PUBLISHED" && 
            !checkPermission(request.user?.id || '', request.user?.role || '', content.author.id)) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        // Increment view count
        await fastify.prisma.content.update({
          where: { id: content.id },
          data: { viewCount: { increment: 1 } },
        });

        return reply.send({
          success: true,
          content,
          message: "Content retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get content by slug error",
          error: error.message,
          slug: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve content"));
      }
    },
  );

  // Get content for reading (optimized for reader)
  fastify.get(
    "/read/:id",
    { preHandler: fastify.authenticateOptional },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const content = await fastify.prisma.content.findUnique({
          where: { id },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            content: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            metadata: true,
            estimatedTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Check access permissions
        if (content.status !== "PUBLISHED" && 
            !checkPermission(request.user?.id || '', request.user?.role || '', content.author.id)) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        // Increment view count only for authenticated users
        if (request.user) {
          await fastify.prisma.content.update({
            where: { id: content.id },
            data: { viewCount: { increment: 1 } },
          });
        }

        // Get additional data based on content type
        let additionalData = {};
        
        if (content.contentType === 'BOOK') {
          // Get chapters for books
          const chapters = await fastify.prisma.chapter.findMany({
            where: { contentId: id },
            select: {
              id: true,
              title: true,
              slug: true,
              body: true,
              order: true,
              wordCount: true,
              readingTime: true,
              metadata: true
            },
            orderBy: { order: 'asc' }
          });
          additionalData = { chapters };
        }

        return reply.send({
          success: true,
          content: {
            ...content,
            ...additionalData
          },
          message: "Content retrieved for reading"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get content for reading error",
          error: error.message,
          id: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve content for reading"));
      }
    },
  );

  // Get content detail view (optimized for different content types)
  fastify.get(
    "/detail/:id",
    { preHandler: fastify.authenticateOptional },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        const content = await fastify.prisma.content.findUnique({
          where: { id },
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            metadata: true,
            estimatedTime: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
            _count: {
              select: {
                highlights: true,
                progress: true,
              },
            },
          },
        });

        if (!content) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        // Check access permissions
        if (content.status !== "PUBLISHED" && 
            !checkPermission(request.user?.id || '', request.user?.role || '', content.author.id)) {
          return reply.code(403).send(errorResponse("Content not accessible"));
        }

        // Get type-specific additional data
        let typeSpecificData = {};
        
        switch (content.contentType) {
          case 'BOOK':
            const chapters = await fastify.prisma.chapter.findMany({
              where: { contentId: id },
              select: {
                id: true,
                title: true,
                slug: true,
                order: true,
                metadata: true,
                createdAt: true
              },
              orderBy: { order: 'asc' }
            });
            typeSpecificData = { 
              chapters,
              chapterCount: chapters.length,
              totalWords: content.metadata?.totalWords || 0
            };
            break;
            
          case 'ARTICLE':
            typeSpecificData = {
              tags: content.metadata?.tags || [],
              category: content.metadata?.category,
              readingLevel: content.metadata?.readingLevel
            };
            break;
            
          case 'NEWSLETTER':
            typeSpecificData = {
              issueNumber: content.metadata?.issueNumber,
              newsletterName: content.metadata?.newsletterName,
              subscribeUrl: content.metadata?.subscribeUrl,
              previousIssues: content.metadata?.previousIssues || []
            };
            break;
        }

        return reply.send({
          success: true,
          content: {
            ...content,
            ...typeSpecificData
          },
          message: "Content details retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get content detail error",
          error: error.message,
          id: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve content details"));
      }
    },
  );

  // Update content by ID (requires authentication and ownership)
  fastify.put(
    "/:id",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;
        const validation = updateContentSchema.safeParse(body);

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

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { id },
          select: { id: true, authorId: true, status: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to update this content"));
        }

        const updateData: any = { ...validation.data };

        // Update estimated time if content changed
        if (updateData.content) {
          updateData.estimatedTime = calculateReadingTime(updateData.content);
        }

        const updatedContent = await fastify.prisma.content.update({
          where: { id },
          data: updateData,
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            estimatedTime: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
        });

        fastify.log.info({
          msg: "Content updated successfully",
          contentId: updatedContent.id,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(updatedContent, "Content updated successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Update content error",
          error: error.message,
          id: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update content"));
      }
    },
  );

  // Update content by slug (requires authentication and ownership)
  fastify.put(
    "/slug/:slug",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { slug } = request.params as { slug: string };
        const body = request.body as any;
        const validation = updateContentSchema.safeParse(body);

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

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { slug },
          select: { id: true, authorId: true, status: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to update this content"));
        }

        const updateData: any = { ...validation.data };

        // Update estimated time if content changed
        if (updateData.content) {
          updateData.estimatedTime = calculateReadingTime(updateData.content);
        }

        const updatedContent = await fastify.prisma.content.update({
          where: { slug },
          data: updateData,
          select: {
            id: true,
            title: true,
            slug: true,
            description: true,
            contentType: true,
            tier: true,
            status: true,
            coverImage: true,
            estimatedTime: true,
            createdAt: true,
            updatedAt: true,
            author: {
              select: {
                id: true,
                username: true,
                avatar: true,
              },
            },
          },
        });

        fastify.log.info({
          msg: "Content updated successfully",
          contentId: updatedContent.id,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(updatedContent, "Content updated successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Update content error",
          error: error.message,
          slug: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update content"));
      }
    },
  );

  // Create content version (requires authentication and ownership)
  fastify.post(
    "/:id/versions",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { id },
          select: { id: true, authorId: true, title: true, content: true, metadata: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to create versions for this content"));
        }

        // Create version in database
        const version = await fastify.prisma.contentVersion.create({
          data: {
            contentId: id,
            version: `v${Date.now()}`,
            title: existingContent.title,
            content: existingContent.content,
            metadata: existingContent.metadata,
            createdBy: request.user!.id,
            description: body.description || 'Auto-saved version'
          }
        });

        fastify.log.info({
          msg: "Content version created",
          contentId: id,
          version: version.version,
          userId: request.user!.id,
        });

        return reply.send({
          success: true,
          version,
          message: "Version created successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Create version error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to create version"));
      }
    },
  );

  // Get content versions (requires authentication and ownership)
  fastify.get(
    "/:id/versions",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { id },
          select: { id: true, authorId: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to view versions for this content"));
        }

        // Get versions from database
        const versions = await fastify.prisma.contentVersion.findMany({
          where: { contentId: id },
          select: {
            id: true,
            version: true,
            description: true,
            createdAt: true,
            creator: {
              select: {
                id: true,
                username: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        });

        return reply.send({
          success: true,
          versions,
          message: "Versions retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get versions error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to retrieve versions"));
      }
    },
  );

  // Delete content by ID (requires authentication and ownership)
  fastify.delete(
    "/:id",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { id },
          select: { id: true, authorId: true, title: true, contentType: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to delete this content"));
        }

        // Clean up extracted images if it's a book
        if (existingContent.contentType === 'BOOK') {
          try {
            const { ChapterProcessor } = await import('../services/chapterProcessor');
            const chapterProcessor = new ChapterProcessor(fastify.prisma);
            await chapterProcessor.cleanupContentImages(existingContent.id);
          } catch (error) {
            fastify.log.warn({ msg: 'Failed to cleanup content images', error: error instanceof Error ? error.message : String(error) });
          }
        }

        // Delete content (cascade will handle related records)
        await fastify.prisma.content.delete({
          where: { id },
        });

        fastify.log.info({
          msg: "Content deleted successfully",
          contentId: existingContent.id,
          title: existingContent.title,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(null, "Content deleted successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Delete content error",
          error: error.message,
          id: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to delete content"));
      }
    },
  );

  // Delete content by slug (requires authentication and ownership)
  fastify.delete(
    "/slug/:slug",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { slug } = request.params as { slug: string };

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { slug },
          select: { id: true, authorId: true, title: true, contentType: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to delete this content"));
        }

        // Clean up extracted images if it's a book
        if (existingContent.contentType === 'BOOK') {
          try {
            const { ChapterProcessor } = await import('../services/chapterProcessor');
            const chapterProcessor = new ChapterProcessor(fastify.prisma);
            await chapterProcessor.cleanupContentImages(existingContent.id);
          } catch (error) {
            fastify.log.warn({ msg: 'Failed to cleanup content images', error: error instanceof Error ? error.message : String(error) });
          }
        }

        // Delete content (cascade will handle related records)
        await fastify.prisma.content.delete({
          where: { slug },
        });

        fastify.log.info({
          msg: "Content deleted successfully",
          contentId: existingContent.id,
          title: existingContent.title,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(
          successResponse(null, "Content deleted successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Delete content error",
          error: error.message,
          slug: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to delete content"));
      }
    },
  );

  // Batch update chapters for books
  fastify.put(
    "/:id/chapters/batch",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { id } = request.params as { id: string };
        const body = request.body as any;

        const validation = chapterBatchSchema.safeParse(body);
        if (!validation.success) {
          return reply.code(400).send(
            validationErrorResponse(
              validation.error.errors.map(
                (err) => `${err.path.join(".")}: ${err.message}`
              )
            )
          );
        }

        // Check if content exists and user has permission
        const existingContent = await fastify.prisma.content.findUnique({
          where: { id },
          select: { id: true, authorId: true, contentType: true, metadata: true },
        });

        if (!existingContent) {
          return reply.code(404).send(errorResponse("Content not found"));
        }

        if (existingContent.contentType !== 'BOOK') {
          return reply.code(400).send(errorResponse("Batch chapter update only available for books"));
        }

        if (!checkPermission(request.user!.id, request.user!.role, existingContent.authorId)) {
          return reply.code(403).send(errorResponse("Not authorized to update chapters"));
        }

        const { chapters } = validation.data;

        // Process chapters in transaction
        const result = await fastify.prisma.$transaction(async (tx) => {
          const updatedChapters = [];

          for (const chapter of chapters) {
            const wordCount = chapter.body.split(/\s+/).filter(word => word.length > 0).length;
            const readingTime = calculateReadingTime(chapter.body);
            const slug = generateSlug(chapter.title);

            if (chapter.id && !chapter.id.startsWith('temp-')) {
              // Update existing chapter
              const updated = await tx.chapter.update({
                where: { id: chapter.id },
                data: {
                  title: chapter.title,
                  body: chapter.body,
                  order: chapter.order,
                  slug,
                  wordCount,
                  readingTime,
                  metadata: chapter.metadata || {}
                }
              });
              updatedChapters.push(updated);
            } else {
              // Create new chapter
              const created = await tx.chapter.create({
                data: {
                  contentId: id,
                  title: chapter.title,
                  body: chapter.body,
                  order: chapter.order,
                  slug,
                  wordCount,
                  readingTime,
                  metadata: chapter.metadata || {}
                }
              });
              updatedChapters.push(created);
            }
          }

          // Update book's total word count and reading time
          const totalWords = updatedChapters.reduce((sum, ch) => sum + ch.wordCount, 0);
          const totalReadingTime = Math.ceil(totalWords / 200);

          await tx.content.update({
            where: { id },
            data: {
              estimatedTime: totalReadingTime,
              metadata: {
                ...existingContent.metadata as any,
                totalWords,
                chapterCount: updatedChapters.length
              }
            }
          });

          return updatedChapters;
        });

        fastify.log.info({
          msg: "Batch chapter update completed",
          contentId: id,
          chaptersUpdated: result.length,
          userId: request.user!.id,
        });

        return reply.send(successResponse(result, "Chapters updated successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Batch chapter update error",
          error: error.message,
          contentId: request.params,
          userId: request.user?.id,
        });

        return reply.code(500).send(errorResponse("Failed to update chapters"));
      }
    }
  );
}