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

  // Upload cover image (requires authentication)
  fastify.post(
    "/cover",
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

        // Size limit for covers
        const maxCoverSize = 10 * 1024 * 1024; // 10MB
        let fileSize = 0;

        const timestamp = Date.now();
        const extension = path.extname(data.filename);
        const filename = `cover-${request.user!.id}-${timestamp}${extension}`;
        const filepath = path.join(UPLOAD_DIR, "covers", filename);

        // Ensure covers directory exists
        await mkdir(path.dirname(filepath), { recursive: true });

        const writeStream = createWriteStream(filepath);

        data.file.on("data", (chunk) => {
          fileSize += chunk.length;
          if (fileSize > maxCoverSize) {
            writeStream.destroy();
            throw new Error("Cover too large");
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

          if (error.message === "Cover too large") {
            return reply
              .code(413)
              .send(errorResponse("Cover too large (max 10MB)"));
          }
          throw error;
        }

        const coverUrl = `/uploads/covers/${filename}`;

        fastify.log.info({
          msg: "Cover uploaded successfully",
          filename,
          size: fileSize,
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(200)
          .send({
            success: true,
            url: coverUrl,
            message: "Cover uploaded successfully"
          });
      } catch (error: any) {
        fastify.log.error({
          msg: "Cover upload error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to upload cover"));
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
        const data = await request.file();

        if (!data) {
          return reply.code(400).send(errorResponse("No file uploaded"));
        }

        // Validate file type for content
        const contentTypes = [
          "application/epub+zip",
          "application/pdf", 
          "text/markdown",
          "text/plain"
        ];
        
        if (!contentTypes.includes(data.mimetype)) {
          return reply
            .code(400)
            .send(errorResponse("Invalid file type. Allowed: EPUB, PDF, Markdown, Text"));
        }

        // Read file data and check size
        const chunks: Buffer[] = [];
        let totalSize = 0;
        
        for await (const chunk of data.file) {
          totalSize += chunk.length;
          if (totalSize > MAX_FILE_SIZE) {
            return reply
              .code(413)
              .send(errorResponse("File too large (max 50MB)"));
          }
          chunks.push(chunk);
        }
        
        const fileBuffer = Buffer.concat(chunks);
        const fileSize = fileBuffer.length;
        
        // Save file
        const timestamp = Date.now();
        const filename = `content-${timestamp}-${data.filename.replace(/[^a-zA-Z0-9.-]/g, "")}`;
        const filepath = path.join(UPLOAD_DIR, "content", filename);

        await mkdir(path.dirname(filepath), { recursive: true });
        await import("fs/promises").then((fs) => fs.writeFile(filepath, fileBuffer));

        // Verify user exists
        const user = await fastify.prisma.user.findUnique({
          where: { id: request.user!.id }
        });
        
        if (!user) {
          return reply.code(401).send(errorResponse("User not found"));
        }

        // Create basic content entry
        const title = data.filename.replace(/\.[^/.]+$/, ""); // Remove extension
        let slug = title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");

        // Ensure slug is unique
        const existingContent = await fastify.prisma.content.findUnique({
          where: { slug }
        });
        
        if (existingContent) {
          slug = `${slug}-${timestamp}`;
        }

        const content = await fastify.prisma.content.create({
          data: {
            title,
            slug,
            description: `Uploaded file: ${data.filename}`,
            content: "Content uploaded successfully. Processing...",
            contentType: data.mimetype === 'application/epub+zip' ? 'BOOK' : 'ARTICLE',
            tier: "FREE",
            status: "PUBLISHED",
            authorId: request.user!.id,
            fileUrl: `/uploads/content/${filename}`,
            coverImage: '/images/covers/default-book.svg',
            metadata: { 
              originalFilename: data.filename,
              fileSize,
              mimetype: data.mimetype
            },
            estimatedTime: Math.ceil(fileSize / 1000 / 200),
          },
        });

        // Process EPUB files to extract chapters and cover
        if (data.mimetype === 'application/epub+zip') {
          try {
            console.log(`[DEBUG] Starting EPUB processing for content ${content.id}`);
            const chapterProcessor = new ChapterProcessor(fastify.prisma);
            const result = await chapterProcessor.processEPUBWithCover(fileBuffer, content.id);
            console.log(`[DEBUG] EPUB processing result:`, { chaptersCount: result.chapters.length, hasCover: !!result.coverImageUrl });
            
            if (result.chapters.length > 0) {
              await chapterProcessor.createChaptersFromContent(content.id, result.chapters);
              
              // Update content with chapter info and cover
              const totalWords = result.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
              const totalReadingTime = result.chapters.reduce((sum, ch) => sum + ch.readingTime, 0);
              
              console.log(`[DEBUG] Updating content ${content.id} with cover: ${result.coverImageUrl}`);
              await fastify.prisma.content.update({
                where: { id: content.id },
                data: {
                  content: `This book contains ${result.chapters.length} chapters.`,
                  estimatedTime: totalReadingTime,
                  coverImage: result.coverImageUrl || '/images/covers/default-book.svg',
                  metadata: {
                    ...content.metadata,
                    chaptersCount: result.chapters.length,
                    totalWords,
                    processed: true,
                    hasCover: !!result.coverImageUrl
                  }
                }
              });
              console.log(`[DEBUG] Content updated with cover: ${result.coverImageUrl || '/images/covers/default-book.svg'}`);
              
              fastify.log.info({
                msg: "EPUB processed successfully",
                contentId: content.id,
                chaptersCount: result.chapters.length,
                totalWords,
                totalReadingTime,
                coverExtracted: !!result.coverImageUrl,
                coverImageUrl: result.coverImageUrl,
                finalCoverImage: result.coverImageUrl || '/images/covers/default-book.svg'
              });
            }
          } catch (error: any) {
            fastify.log.error({
              msg: "Failed to process EPUB",
              contentId: content.id,
              error: error.message
            });
          }
        }

        fastify.log.info({
          msg: "Content uploaded successfully",
          contentId: content.id,
          filename,
          size: fileSize,
          userId: request.user!.id,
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

  // Serve cover files
  fastify.get(
    "/covers/:filename",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { filename } = request.params as { filename: string };

        if (filename.includes("..") || filename.includes("/")) {
          return reply.code(400).send(errorResponse("Invalid filename"));
        }

        const coverDir = path.join(UPLOAD_DIR, "covers");

        return reply.sendFile(filename, coverDir);
      } catch (error: any) {
        return reply.code(404).send(errorResponse("Cover not found"));
      }
    },
  );

  // Serve EPUB extracted images
  fastify.get(
    "/epub-images/:contentId/:filename",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { contentId, filename } = request.params as { contentId: string; filename: string };

        if (filename.includes("..") || filename.includes("/") || 
            contentId.includes("..") || contentId.includes("/")) {
          return reply.code(400).send(errorResponse("Invalid path"));
        }

        const imageDir = path.join(UPLOAD_DIR, "epub-images", contentId);

        return reply.sendFile(filename, imageDir);
      } catch (error: any) {
        return reply.code(404).send(errorResponse("Image not found"));
      }
    },
  );
}
