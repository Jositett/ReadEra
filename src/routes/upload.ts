import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { pipeline } from "stream/promises";
import { createWriteStream } from "fs";
import { mkdir } from "fs/promises";
import path from "path";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";
import { ChapterProcessor } from "../services/chapterProcessor";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
const ALLOWED_TYPES = [
  "application/epub+zip",
  "application/pdf",
  "text/markdown",
  "text/plain",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export async function uploadRoutes(fastify: FastifyInstance) {
  // Ensure upload directory exists
  await mkdir(UPLOAD_DIR, { recursive: true });

  // Upload file (requires authentication)
  fastify.post(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const data = await request.file();

        if (!data) {
          return reply.code(400).send(errorResponse("No file uploaded"));
        }

        // Validate file type
        if (!ALLOWED_TYPES.includes(data.mimetype)) {
          return reply
            .code(400)
            .send(
              errorResponse(
                `Invalid file type. Allowed types: ${ALLOWED_TYPES.join(", ")}`,
              ),
            );
        }

        // Generate unique filename
        const timestamp = Date.now();
        const filename = `${timestamp}-${data.filename.replace(/[^a-zA-Z0-9.-]/g, "")}`;
        const filepath = path.join(UPLOAD_DIR, filename);

        // Check file size during upload
        let fileSize = 0;
        const writeStream = createWriteStream(filepath);

        // Monitor file size
        data.file.on("data", (chunk) => {
          fileSize += chunk.length;
          if (fileSize > MAX_FILE_SIZE) {
            writeStream.destroy();
            throw new Error("File too large");
          }
        });

        try {
          await pipeline(data.file, writeStream);
        } catch (error: any) {
          // Clean up partial file
          try {
            await import("fs/promises").then((fs) => fs.unlink(filepath));
          } catch {
            // Ignore cleanup errors
          }

          if (error.message === "File too large") {
            return reply
              .code(413)
              .send(errorResponse("File too large (max 50MB)"));
          }
          throw error;
        }

        const fileInfo = {
          id: `file_${timestamp}`,
          filename: data.filename,
          originalName: data.filename,
          mimetype: data.mimetype,
          size: fileSize,
          path: `/uploads/${filename}`,
          uploadedBy: request.user!.id,
          uploadedAt: new Date().toISOString(),
        };

        fastify.log.info({
          msg: "File uploaded successfully",
          fileId: fileInfo.id,
          filename: data.filename,
          size: fileSize,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(201)
          .send(successResponse(fileInfo, "File uploaded successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "File upload error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to upload file"));
      }
    },
  );

  // Upload avatar (requires authentication)
  fastify.post(
    "/avatar",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const data = await request.file();

        if (!data) {
          return reply.code(400).send(errorResponse("No file uploaded"));
        }

        // Validate image type
        const imageTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!imageTypes.includes(data.mimetype)) {
          return reply
            .code(400)
            .send(
              errorResponse("Invalid image type. Allowed: JPEG, PNG, WebP"),
            );
        }

        // Smaller size limit for avatars
        const maxAvatarSize = 5 * 1024 * 1024; // 5MB
        let fileSize = 0;

        const timestamp = Date.now();
        const extension = path.extname(data.filename);
        const filename = `avatar-${request.user!.id}-${timestamp}${extension}`;
        const filepath = path.join(UPLOAD_DIR, "avatars", filename);

        // Ensure avatars directory exists
        await mkdir(path.dirname(filepath), { recursive: true });

        const writeStream = createWriteStream(filepath);

        data.file.on("data", (chunk) => {
          fileSize += chunk.length;
          if (fileSize > maxAvatarSize) {
            writeStream.destroy();
            throw new Error("Avatar too large");
          }
        });

        try {
          await pipeline(data.file, writeStream);
        } catch (error: any) {
          try {
            await import("fs/promises").then((fs) => fs.unlink(filepath));
          } catch {
            // Ignore cleanup errors
          }

          if (error.message === "Avatar too large") {
            return reply
              .code(413)
              .send(errorResponse("Avatar too large (max 5MB)"));
          }
          throw error;
        }

        const avatarUrl = `/uploads/avatars/${filename}`;

        // Update user avatar in database
        await fastify.prisma.user.update({
          where: { id: request.user!.id },
          data: { avatar: avatarUrl },
        });

        fastify.log.info({
          msg: "Avatar uploaded successfully",
          filename,
          size: fileSize,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(200)
          .send({
            success: true,
            avatarUrl,
            message: "Avatar uploaded successfully"
          });
      } catch (error: any) {
        fastify.log.error({
          msg: "Avatar upload error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to upload avatar"));
      }
    },
  );

  // Upload content file (requires authentication)
  fastify.post(
    "/content",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const parts = request.parts();
        let file: any = null;
        let title = '';
        let description = '';
        let contentType = 'ARTICLE';
        let metadata = {};
        let chapters: any[] = [];

        for await (const part of parts) {
          if (part.type === 'file') {
            file = part;
          } else {
            const value = (part as any).value;
            if (part.fieldname === 'title') title = value;
            if (part.fieldname === 'description') description = value;
            if (part.fieldname === 'contentType') contentType = value;
            if (part.fieldname === 'metadata') {
              try {
                metadata = JSON.parse(value);
              } catch (e) {
                console.warn('Invalid metadata JSON:', e);
              }
            }
            if (part.fieldname === 'chapters') {
              try {
                chapters = JSON.parse(value);
              } catch (e) {
                console.warn('Invalid chapters JSON:', e);
              }
            }
          }
        }

        if (!file) {
          return reply.code(400).send(errorResponse("No file uploaded"));
        }

        if (!title) {
          return reply.code(400).send(errorResponse("Title is required"));
        }

        // Validate file type for content
        const contentTypes = [
          "application/epub+zip",
          "application/pdf", 
          "text/markdown",
          "text/plain"
        ];
        
        if (!contentTypes.includes(file.mimetype)) {
          return reply
            .code(400)
            .send(errorResponse("Invalid file type. Allowed: EPUB, PDF, Markdown, Text"));
        }

        // Check file size and save file
        let fileSize = 0;
        const timestamp = Date.now();
        const filename = `content-${timestamp}-${file.filename.replace(/[^a-zA-Z0-9.-]/g, "")}`;
        const filepath = path.join(UPLOAD_DIR, "content", filename);

        // Ensure content directory exists
        await mkdir(path.dirname(filepath), { recursive: true });

        // Read file data and check size
        const chunks: Buffer[] = [];
        let totalSize = 0;
        
        for await (const chunk of file.file) {
          totalSize += chunk.length;
          if (totalSize > MAX_FILE_SIZE) {
            return reply
              .code(400)
              .send(errorResponse("File too large (max 50MB)"));
          }
          chunks.push(chunk);
        }
        
        const fileBuffer = Buffer.concat(chunks);
        fileSize = fileBuffer.length;
        
        // Write file
        await import("fs/promises").then((fs) => fs.writeFile(filepath, fileBuffer));

        // Create content entry in database
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        const content = await fastify.prisma.content.create({
          data: {
            title,
            slug,
            description: description || undefined,
            content: file.mimetype === 'application/epub+zip' ? null : "Content uploaded successfully. Processing...",
            contentType: contentType as any,
            tier: "FREE",
            status: "PUBLISHED",
            authorId: request.user!.id,
            fileUrl: `/uploads/content/${filename}`,
            coverImage: (metadata as any)?.coverImage || '/images/covers/default-book.svg',
            metadata: { 
              ...metadata,
              originalFilename: file.filename,
              fileSize,
              mimetype: file.mimetype
            },
            estimatedTime: (metadata as any)?.estimatedReadTime || Math.ceil(fileSize / 1000 / 200),
          },
        });

        // Process chapters if provided from frontend
        if (chapters && chapters.length > 0) {
          try {
            // Create chapters directly from frontend data
            for (const chapter of chapters) {
              await fastify.prisma.chapter.create({
                data: {
                  contentId: content.id,
                  title: chapter.title,
                  slug: chapter.slug,
                  body: chapter.content,
                  order: chapter.order,
                  wordCount: chapter.wordCount || 0,
                  readingTime: chapter.readingTime || 0,
                  metadata: chapter.metadata || {}
                }
              });
            }
            
            fastify.log.info({
              msg: 'Chapters created successfully',
              contentId: content.id,
              chapterCount: chapters.length
            });
          } catch (error) {
            fastify.log.warn({
              msg: 'Chapter creation failed',
              error: error instanceof Error ? error.message : String(error)
            });
          }
        } else if (file.mimetype === 'application/epub+zip') {
          // Fallback to server-side processing if no chapters provided
          try {
            const chapterProcessor = new ChapterProcessor(fastify.prisma);
            const processedChapters = await chapterProcessor.processEPUBChapters(fileBuffer);
            
            if (processedChapters.length > 0) {
              await chapterProcessor.createChaptersFromContent(content.id, processedChapters);
              
              // Update estimated reading time based on chapters
              const totalWords = processedChapters.reduce((sum, ch) => sum + (ch.wordCount || 0), 0);
              await fastify.prisma.content.update({
                where: { id: content.id },
                data: { estimatedTime: Math.ceil(totalWords / 200) }
              });
            }
          } catch (error) {
            fastify.log.warn({
              msg: 'Server-side EPUB processing failed',
              error: error instanceof Error ? error.message : String(error)
            });
          }
        }

        fastify.log.info({
          msg: "Content uploaded and created successfully",
          contentId: content.id,
          filename,
          size: fileSize,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(201)
          .send({
            success: true,
            content: {
              id: content.id,
              title: content.title,
              slug: content.slug
            },
            message: "Content uploaded successfully"
          });
      } catch (error: any) {
        fastify.log.error({
          msg: "Content upload error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to upload content"));
      }
    },
  );

  // Process uploaded content file (requires authentication)
  fastify.post(
    "/process/:fileId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { fileId } = request.params as { fileId: string };
        const body = request.body as any;

        const schema = z.object({
          title: z.string().min(1).max(255),
          description: z.string().optional(),
          contentType: z.enum(["BOOK", "ARTICLE", "NEWSLETTER"]),
          tier: z.enum(["FREE", "PREMIUM", "PRO"]).default("FREE"),
        });

        const validation = schema.safeParse(body);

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

        const { title, description, contentType, tier } = validation.data;

        // For now, create a placeholder content entry
        // In a real implementation, this would process the file content
        const slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        const content = await fastify.prisma.content.create({
          data: {
            title,
            slug,
            description,
            content: "Content processing in progress...",
            contentType,
            tier,
            status: "DRAFT",
            authorId: request.user!.id,
            metadata: { fileId, processingStatus: "pending" },
            estimatedTime: 0,
          },
          select: {
            id: true,
            title: true,
            slug: true,
            status: true,
            createdAt: true,
          },
        });

        fastify.log.info({
          msg: "Content processing initiated",
          contentId: content.id,
          fileId,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(201)
          .send(
            successResponse(
              content,
              "Content processing initiated successfully",
            ),
          );
      } catch (error: any) {
        fastify.log.error({
          msg: "Content processing error",
          error: error.message,
          fileId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to process content"));
      }
    },
  );

  // Serve uploaded files (with access control)
  fastify.get(
    "/:filename",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { filename } = request.params as { filename: string };

        // Basic security check
        if (filename.includes("..") || filename.includes("/")) {
          return reply.code(400).send(errorResponse("Invalid filename"));
        }

        return reply.sendFile(filename, UPLOAD_DIR);
      } catch (error: any) {
        fastify.log.error({
          msg: "File serve error",
          error: error.message,
          filename: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply.code(404).send(errorResponse("File not found"));
      }
    },
  );

  // Get job status (requires authentication)
  fastify.get(
    "/job/:jobId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { jobId } = request.params as { jobId: string };

        // For now, return a mock job status
        // In a real implementation, this would check the actual job queue
        const jobStatus = {
          id: jobId,
          status: "completed",
          progress: 100,
          result: {
            contentId: "mock_content_id",
            processedAt: new Date().toISOString()
          }
        };

        return reply.send({
          success: true,
          job: jobStatus,
          message: "Job status retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get job status error",
          error: error.message,
          jobId: request.params,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve job status"));
      }
    },
  );

  // Serve avatar files
  fastify.get(
    "/avatars/:filename",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { filename } = request.params as { filename: string };

        if (filename.includes("..") || filename.includes("/")) {
          return reply.code(400).send(errorResponse("Invalid filename"));
        }

        const avatarDir = path.join(UPLOAD_DIR, "avatars");

        return reply.sendFile(filename, avatarDir);
      } catch (error: any) {
        return reply.code(404).send(errorResponse("Avatar not found"));
      }
    },
  );
}
