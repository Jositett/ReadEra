import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { prisma } from '../server';
import { successResponse, errorResponse } from '../utils/response';

const requireAdmin = async (request: FastifyRequest, reply: FastifyReply) => {
  if (!request.user || request.user.role !== 'ADMIN') {
    return reply.code(403).send({ error: 'Admin access required' });
  }
};

export async function adminRoutes(fastify: FastifyInstance) {
  // Admin stats endpoint
  fastify.get('/stats', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const [totalUsers, totalContent, totalHighlights, recentUsers, recentContent] = await Promise.all([
        prisma.user.count(),
        prisma.content.count(),
        prisma.highlight.count(),
        prisma.user.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
            createdAt: true,
          },
        }),
        prisma.content.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            title: true,
            status: true,
            createdAt: true,
            author: {
              select: { username: true },
            },
          },
        }),
      ]);

      const activeUsers = await prisma.user.count({
        where: {
          updatedAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
          },
        },
      });

      return successResponse({
        totalUsers,
        totalContent,
        totalHighlights,
        activeUsers,
        recentUsers,
        recentContent,
      });
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to fetch admin stats'));
    }
  });

  // Get all users with stats
  fastify.get('/users', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          tier: true,
          createdAt: true,
          _count: {
            select: {
              content: true,
              highlights: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return successResponse(users);
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to fetch users'));
    }
  });

  // Update user role
  fastify.patch('/users/:userId', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const { userId } = request.params as { userId: string };
      const { role } = request.body as { role: string };

      const user = await prisma.user.update({
        where: { id: userId },
        data: { role: role as any },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
        },
      });

      return successResponse(user);
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to update user role'));
    }
  });

  // Get all content with stats
  fastify.get('/content', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const content = await prisma.content.findMany({
        select: {
          id: true,
          title: true,
          status: true,
          contentType: true,
          tier: true,
          viewCount: true,
          createdAt: true,
          author: {
            select: { username: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      return successResponse(content);
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to fetch content'));
    }
  });

  // Update content status
  fastify.patch('/content/:contentId', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const { contentId } = request.params as { contentId: string };
      const { status } = request.body as { status: string };

      const content = await prisma.content.update({
        where: { id: contentId },
        data: { status: status as any },
        select: {
          id: true,
          title: true,
          status: true,
        },
      });

      return successResponse(content);
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to update content status'));
    }
  });

  // Delete content
  fastify.delete('/content/:contentId', {
    preHandler: [fastify.authenticate, requireAdmin],
  }, async (request, reply) => {
    try {
      const { contentId } = request.params as { contentId: string };

      await prisma.content.delete({
        where: { id: contentId },
      });

      return successResponse({ message: 'Content deleted successfully' });
    } catch (error) {
      return reply.code(500).send(errorResponse('Failed to delete content'));
    }
  });
}