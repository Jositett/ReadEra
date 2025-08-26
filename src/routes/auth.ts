import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
} from "../utils/password";
import { generateRefreshToken, refreshAccessToken } from "../utils/jwt";
import {
  successResponse,
  errorResponse,
  validationErrorResponse,
} from "../utils/response";

// Extend FastifyInstance to include prisma and authentication decorators
declare module "fastify" {
  interface FastifyInstance {
    prisma: any; // eslint-disable-line @typescript-eslint/no-explicit-any
    authenticate: (
      request: FastifyRequest,
      reply: FastifyReply,
    ) => Promise<void>;
    jwt: {
      sign: (payload: Record<string, unknown>) => string;
    };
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
const registerSchema = z
  .object({
    email: z.string().email("Invalid email format"),
    username: z
      .string()
      .min(3, "Username must be at least 3 characters")
      .max(50, "Username must be less than 50 characters"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, "Refresh token is required"),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

/**
 * Authentication Routes
 * Handles user registration, login, logout, and token management
 */
export async function authRoutes(fastify: FastifyInstance) {
  // Register new user
  fastify.post(
    "/register",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as {
          email: string;
          username: string;
          password: string;
          confirmPassword: string;
        };
        // Log the incoming request body for debugging
        fastify.log.info({
          msg: "Registration attempt",
          body: { ...body, password: "[REDACTED]", confirmPassword: "[REDACTED]" },
          timestamp: new Date().toISOString(),
        });

        const validation = registerSchema.safeParse(body);

        if (!validation.success) {
          fastify.log.error({
            msg: "Registration validation failed",
            errors: validation.error.errors,
            timestamp: new Date().toISOString(),
          });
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

        const { email, username, password } = validation.data;

        // Check if user already exists
        const existingUser = await fastify.prisma.user.findFirst({
          where: {
            OR: [{ email: email.toLowerCase() }, { username }],
          },
        });

        if (existingUser) {
          return reply
            .code(409)
            .send(
              errorResponse(
                existingUser.email === email.toLowerCase()
                  ? "Email already registered"
                  : "Username already taken",
              ),
            );
        }

        // Validate password strength
        const passwordValidation = validatePasswordStrength(password);
        if (!passwordValidation.isValid) {
          fastify.log.error({
            msg: "Password strength validation failed",
            errors: passwordValidation.errors,
            timestamp: new Date().toISOString(),
          });
          return reply
            .code(400)
            .send(validationErrorResponse(passwordValidation.errors));
        }

        // Hash password
        const passwordHash = await hashPassword(password);

        // Create user
        const user = await fastify.prisma.user.create({
          data: {
            email: email.toLowerCase(),
            username,
            passwordHash,
            role: "USER",
            tier: "FREE",
          },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            createdAt: true,
          },
        });

        // Generate tokens using consistent method
        const tokenPayload = {
          id: user.id,
          email: user.email,
          role: user.role,
        };
        
        const accessToken = fastify.jwt.sign(tokenPayload);
        const refreshToken = await generateRefreshToken(tokenPayload);
        
        const tokens = {
          accessToken,
          refreshToken,
        };
        
        fastify.log.info({
          msg: "Tokens generated for registration",
          userId: user.id,
          accessTokenLength: accessToken.length,
          timestamp: new Date().toISOString(),
        });

        fastify.log.info({
          msg: "User registered successfully",
          userId: user.id,
          email: user.email,
          timestamp: new Date().toISOString(),
        });

        return reply.code(201).send({
          success: true,
          data: {
            user,
            ...tokens,
          },
          message: "User registered successfully"
        });
      } catch (error) {
        fastify.log.error({
          msg: "Registration error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Registration failed"));
      }
    },
  );

  // Login user
  fastify.post(
    "/login",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as {
          email: string;
          password: string;
        };
        const validation = loginSchema.safeParse(body);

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

        const { email, password } = validation.data;

        // Find user
        const user = await fastify.prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          select: {
            id: true,
            email: true,
            username: true,
            passwordHash: true,
            role: true,
            tier: true,
            createdAt: true,
          },
        });

        if (!user) {
          return reply
            .code(401)
            .send(errorResponse("Invalid email or password"));
        }

        // Verify password
        const isPasswordValid = await verifyPassword(
          password,
          user.passwordHash,
        );
        if (!isPasswordValid) {
          return reply
            .code(401)
            .send(errorResponse("Invalid email or password"));
        }

        // Generate tokens using consistent method
        const tokenPayload = {
          id: user.id,
          email: user.email,
          role: user.role,
        };
        
        const accessToken = fastify.jwt.sign(tokenPayload);
        const refreshToken = await generateRefreshToken(tokenPayload);
        
        const tokens = {
          accessToken,
          refreshToken,
        };
        
        fastify.log.info({
          msg: "Tokens generated for login",
          userId: user.id,
          accessTokenLength: accessToken.length,
          timestamp: new Date().toISOString(),
        });

        // Remove password hash from response
        const { passwordHash: _passwordHash, ...userWithoutPassword } = user;
        void _passwordHash; // Suppress unused warning

        fastify.log.info({
          msg: "User logged in successfully",
          userId: user.id,
          email: user.email,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          data: {
            user: userWithoutPassword,
            ...tokens,
          },
          message: "Login successful"
        });
      } catch (error) {
        fastify.log.error({
          msg: "Login error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Login failed"));
      }
    },
  );

  // Refresh access token
  fastify.post(
    "/refresh",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as {
          refreshToken: string;
        };
        const validation = refreshTokenSchema.safeParse(body);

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

        const { refreshToken } = validation.data;

        // Generate new access token
        const accessToken = await refreshAccessToken(refreshToken);

        return reply.send({
          success: true,
          data: {
            accessToken,
          },
          message: "Token refreshed successfully"
        });
      } catch (error) {
        fastify.log.error({
          msg: "Token refresh error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply.code(401).send(errorResponse("Invalid refresh token"));
      }
    },
  );

  // Logout user (client-side token removal)
  fastify.post(
    "/logout",
    async (request: FastifyRequest, reply: FastifyReply) => {
      // In a more advanced implementation, you might want to blacklist tokens
      // For now, we just return success since tokens are stateless

      if (request.user) {
        fastify.log.info({
          msg: "User logged out",
          userId: request.user.id,
          timestamp: new Date().toISOString(),
        });
      }

      return reply.send({
        success: true,
        message: "Logged out successfully"
      });
    },
  );

  // Change password (requires authentication)
  fastify.post(
    "/change-password",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as {
          currentPassword: string;
          newPassword: string;
          confirmPassword: string;
        };
        const validation = changePasswordSchema.safeParse(body);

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

        const { currentPassword, newPassword } = validation.data;
        // Since this route has authenticate preHandler, user is guaranteed to exist
        const userId = request.user!.id;

        // Get current user with password hash
        const user = await fastify.prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, passwordHash: true },
        });

        if (!user) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        // Verify current password
        const isCurrentPasswordValid = await verifyPassword(
          currentPassword,
          user.passwordHash,
        );
        if (!isCurrentPasswordValid) {
          return reply
            .code(400)
            .send(errorResponse("Current password is incorrect"));
        }

        // Validate new password strength
        const passwordValidation = validatePasswordStrength(newPassword);
        if (!passwordValidation.isValid) {
          return reply
            .code(400)
            .send(validationErrorResponse(passwordValidation.errors));
        }

        // Hash new password
        const newPasswordHash = await hashPassword(newPassword);

        // Update password
        await fastify.prisma.user.update({
          where: { id: userId },
          data: { passwordHash: newPasswordHash },
        });

        fastify.log.info({
          msg: "Password changed successfully",
          userId,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          message: "Password changed successfully"
        });
      } catch (error) {
        fastify.log.error({
          msg: "Change password error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("Password change failed"));
      }
    },
  );

  // OAuth callback endpoint for Auth.js integration
  fastify.post(
    "/oauth",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = request.body as {
          email: string;
          name?: string;
          image?: string;
          provider: string;
        };

        const { email, name, image, provider } = body;

        if (!email) {
          return reply.code(400).send(errorResponse("Email is required"));
        }

        // Check if user exists
        let user = await fastify.prisma.user.findUnique({
          where: { email: email.toLowerCase() },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            tier: true,
            avatar: true,
            createdAt: true,
          },
        });

        if (!user) {
          // Create new user from OAuth
          const username = name || email.split('@')[0];
          let finalUsername = username;
          let counter = 1;

          // Ensure unique username
          while (await fastify.prisma.user.findUnique({ where: { username: finalUsername } })) {
            finalUsername = `${username}${counter++}`;
          }

          user = await fastify.prisma.user.create({
            data: {
              email: email.toLowerCase(),
              username: finalUsername,
              passwordHash: '', // OAuth users don't have passwords
              role: 'USER',
              tier: 'FREE',
              avatar: image,
            },
            select: {
              id: true,
              email: true,
              username: true,
              role: true,
              tier: true,
              avatar: true,
              createdAt: true,
            },
          });

          fastify.log.info({
            msg: "New OAuth user created",
            userId: user.id,
            email: user.email,
            provider,
            timestamp: new Date().toISOString(),
          });
        }

        // Generate tokens
        const tokenPayload = {
          id: user.id,
          email: user.email,
          role: user.role,
        };

        const accessToken = fastify.jwt.sign(tokenPayload);
        const refreshToken = await generateRefreshToken(tokenPayload);
        
        const tokens = {
          accessToken,
          refreshToken,
        };

        fastify.log.info({
          msg: "OAuth login successful",
          userId: user.id,
          email: user.email,
          provider,
          timestamp: new Date().toISOString(),
        });

        return reply.send({
          success: true,
          data: {
            user,
            ...tokens,
          },
          message: "OAuth login successful"
        });
      } catch (error) {
        fastify.log.error({
          msg: "OAuth error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply.code(500).send(errorResponse("OAuth login failed"));
      }
    },
  );

  // Get current user profile (requires authentication)
  fastify.get(
    "/me",
    { preHandler: fastify.authenticate },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        // Since this route has authenticate preHandler, user is guaranteed to exist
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
          },
        });

        if (!user) {
          return reply.code(404).send(errorResponse("User not found"));
        }

        return reply.send({
          success: true,
          data: {
            user
          },
          message: "Profile retrieved successfully"
        });
      } catch (error) {
        fastify.log.error({
          msg: "Get profile error",
          error: error instanceof Error ? error.message : String(error),
          timestamp: new Date().toISOString(),
        });

        return reply
          .code(500)
          .send(errorResponse("Failed to retrieve profile"));
      }
    },
  );
}
