import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";

// Extend FastifyInstance to include prisma decorator
declare module "fastify" {
  interface FastifyInstance {
    prisma: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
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

// Validation schemas
const updateProfileSchema = z.object({
  username: z.string().min(3).max(50).optional(),
  email: z.string().email().optional(),
  avatar: z.string().optional(),
  preferences: z.record(z.any()).optional(),
});

// TODO: Implement password change functionality
// const changePasswordSchema = z
//   .object({
//     currentPassword: z.string().min(1, "Current password is required"),
//     newPassword: z
//       .string()
//       .min(8, "New password must be at least 8 characters"),
//     confirmPassword: z.string(),
//   })
//   .refine((data) => data.newPassword === data.confirmPassword, {
//     message: "Passwords don't match",
//     path: ["confirmPassword"],
//   });

const userQuerySchema = z.object({
  page: z.string().transform(Number).optional().default("1"),
  limit: z.string().transform(Number).optional().default("10"),
  search: z.string().optional(),
  role: z.enum(["ADMIN", "EDITOR", "MODERATOR", "USER"]).optional(),
});

/**
 * User Management Routes
 * Handles user profile management, preferences, and user administration
 */
export async function userRoutes(fastify: FastifyInstance) {
  // Get current user profile (requires authentication)
  fastify.get(
    "/me",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = await fastify.prisma.user.findUnique({
          where: { id: request.user!.id },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            preferences: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                content: true,
                highlights: true,
                subscriptions: true,
              },
            },
          },
        });

        if (!user) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        return reply.send({
          success: true,
          user,
          message: "Profile retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get profile error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve profile"));
      }
    },
  );

  // Update user profile (requires authentication)
  fastify.put(
    "/me",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as any;
        const validation = updateProfileSchema.safeParse(body);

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

        const { username, email, avatar, preferences } = validation.data;

        // Check if username is already taken by another user
        if (username) {
          const existingUser = await fastify.prisma.user.findFirst({
            where: {
              username: username,
              id: { not: request.user!.id },
            },
          });

          if (existingUser) {
            return reply
              .code(409)
              .send(errorResponse("Username already taken"));
          }
        }

        // Check if email is already taken by another user
        if (email) {
          const existingUser = await fastify.prisma.user.findFirst({
            where: {
              email: email,
              id: { not: request.user!.id },
            },
          });

          if (existingUser) {
            return reply
              .code(409)
              .send(errorResponse("Email already taken"));
          }
        }

        const updatedUser = await fastify.prisma.user.update({
          where: { id: request.user!.id },
          data: {
            ...(username && { username }),
            ...(email && { email }),
            ...(avatar && { avatar }),
            ...(preferences && { preferences }),
          },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            preferences: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        fastify.log.info({
          msg: "Profile updated successfully",
          userId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          user: updatedUser,
          message: "Profile updated successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Update profile error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update profile"));
      }
    },
  );

  // Get user's reading statistics (requires authentication)
  fastify.get(
    "/me/stats",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Add null check for request.user
        if (!request.user || !request.user.id) {
          fastify.log.error({
            msg: "User not found in request after authentication",
            user: request.user,
            url: request.url,
            timestamp: new Date().toISOString(),
          });
          return reply.code(401).send(errorResponse("Authentication required"));
        }

        const userId = request.user.id;

        // Get user's content count
        const contentCount = await fastify.prisma.content.count({
          where: { authorId: userId },
        });

        // Get user's reading progress stats
        const readingProgress = await fastify.prisma.readingProgress.findMany({
          where: { userId },
          include: {
            content: {
              select: {
                estimatedTime: true,
                contentType: true,
              },
            },
          },
        });

        const totalReadContent = readingProgress.length;
        const completedContent = readingProgress.filter(
          (p: any) => p.progress >= 100,
        ).length;
        const totalReadingTime = readingProgress.reduce(
          (sum: number, p: any) => sum + p.timeSpent,
          0,
        );

        // Get user's highlights count
        const highlightsCount = await fastify.prisma.highlight.count({
          where: { userId },
        });

        // Get recent activity
        const recentContent = await fastify.prisma.content.findMany({
          where: { authorId: userId },
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                progress: true,
                highlights: true,
              },
            },
          },
          orderBy: { updatedAt: "desc" },
          take: 5,
        });

        const stats = {
          totalReadingTime, // in seconds
          completedContent,
          totalHighlights: highlightsCount,
          contentCreated: contentCount,
          contentRead: totalReadContent,
          completionRate:
            totalReadContent > 0
              ? (completedContent / totalReadContent) * 100
              : 0,
          recentActivity: {
            content: recentContent,
          },
        };

        return reply.send({
          success: true,
          stats,
          message: "User statistics retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get user stats error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve statistics"));
      }
    },
  );

  // Get user by ID (admin only or public profile)
  fastify.get(
    "/:userId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { userId } = request.params as { userId: string };

        // Check if requesting user is admin or viewing their own profile
        const isOwnProfile = request.user?.id === userId;
        const isAdmin = request.user?.role === "ADMIN";

        if (!isOwnProfile && !isAdmin) {
          // Return limited public profile
          const publicProfile = await fastify.prisma.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              username: true,
              avatar: true,
              createdAt: true,
              _count: {
                select: {
                  content: {
                    where: { status: "PUBLISHED" },
                  },
                  follows: true,
                },
              },
            },
          });

          if (!publicProfile) {
            return reply.code(404).send(errorResponse("User not found"));
          }

          return reply.send(
            successResponse(
              publicProfile,
              "Public profile retrieved successfully",
            ),
          );
        }

        // Return full profile for admin or own profile
        const user = await fastify.prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            preferences: true,
            createdAt: true,
            updatedAt: true,
            _count: {
              select: {
                content: true,
                highlights: true,
                subscriptions: true,
              },
            },
          },
        });

        if (!user) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        return reply.send(
          successResponse(user, "User profile retrieved successfully"),
        );
      } catch (error: any) {
        fastify.log.error({
          msg: "Get user by ID error",
          error: error.message,
          userId: request.params,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve user"));
      }
    },
  );

  // Get all users (admin only)
  fastify.get(
    "/",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Check if user is admin
        if (request.user!.role !== "ADMIN") {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to view users"));
        }

        const query = request.query as any;
        const validation = userQuerySchema.safeParse(query);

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

        const { page = 1, limit = 10, search, role } = validation.data;
        const skip = (page - 1) * limit;

        const where: any = {};

        if (role) where.role = role;

        if (search) {
          where.OR = [
            { email: { contains: search, mode: "insensitive" } },
            { username: { contains: search, mode: "insensitive" } },
          ];
        }

        const [users, total] = await Promise.all([
          fastify.prisma.user.findMany({
            where,
            select: {
              id: true,
              email: true,
              username: true,
              role: true,
              tier: true,
              avatar: true,
              createdAt: true,
              updatedAt: true,
              _count: {
                select: {
                  content: true,
                },
              },
            },
            skip,
            take: limit,
            orderBy: { createdAt: "desc" },
          }),
          fastify.prisma.user.count({ where }),
        ]);

        const totalPages = Math.ceil(total / limit);

        return reply.send({
          success: true,
          users,
          pagination: {
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
          },
          message: "Users retrieved successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Get users error",
          error: error.message,
          userId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to retrieve users"));
      }
    },
  );

  // Update user (admin only)
  fastify.put(
    "/:userId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Check if user is admin
        if (request.user!.role !== "ADMIN") {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to update users"));
        }

        const { userId } = request.params as { userId: string };
        const body = request.body as any;

        // Check if user exists
        const existingUser = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!existingUser) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        const updatedUser = await fastify.prisma.user.update({
          where: { id: userId },
          data: body,
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        fastify.log.info({
          msg: "User updated by admin",
          userId,
          adminId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          user: updatedUser,
          message: "User updated successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Update user error",
          error: error.message,
          userId: request.params,
          adminId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update user"));
      }
    },
  );

  // Update user role (admin only)
  fastify.put(
    "/:userId/role",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Check if user is admin
        if (request.user!.role !== "ADMIN") {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to update user roles"));
        }

        const { userId } = request.params as { userId: string };
        const { role } = request.body as { role: string };

        // Check if user exists
        const existingUser = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!existingUser) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        const updatedUser = await fastify.prisma.user.update({
          where: { id: userId },
          data: { role },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        fastify.log.info({
          msg: "User role updated by admin",
          userId,
          newRole: role,
          adminId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          user: updatedUser,
          message: "User role updated successfully"
        });
      } catch (error: any) {
        fastify.log.error({
          msg: "Update user role error",
          error: error.message,
          userId: request.params,
          adminId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to update user role"));
      }
    },
  );

  // Delete user (admin only)
  fastify.delete(
    "/:userId",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Check if user is admin
        if (request.user!.role !== "ADMIN") {
          return reply
            .code(403)
            .send(errorResponse("Not authorized to delete users"));
        }

        const { userId } = request.params as { userId: string };

        // Check if user exists
        const existingUser = await fastify.prisma.user.findUnique({
          where: { id: userId },
        });

        if (!existingUser) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        // Delete user (cascade will handle related records)
        await fastify.prisma.user.delete({
          where: { id: userId },
        });

        fastify.log.info({
          msg: "User deleted by admin",
          userId,
          adminId: request.user!.id,
          timestamp: new Date().toISOString(),
        });

        return reply.send(successResponse(null, "User deleted successfully"));
      } catch (error: any) {
        fastify.log.error({
          msg: "Delete user error",
          error: error.message,
          userId: request.params,
          adminId: request.user?.id,
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Failed to delete user"));
      }
    },
  );
}
