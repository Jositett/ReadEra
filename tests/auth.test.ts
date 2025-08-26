import Fastify from 'fastify';
import { authRoutes } from '../src/routes/auth';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase } from './setup';

const STRONG_PASSWORD = 'MyStr0ng!Pass';

describe('Authentication Routes', () => {
  let app: any;

  beforeAll(async () => {
    app = Fastify();
    
    // Register JWT plugin
    await app.register(import('@fastify/jwt'), {
      secret: process.env.JWT_SECRET || 'test-secret-key'
    });
    
    // Register Prisma
    app.decorate('prisma', prisma);
    
    // Register auth plugin
    await app.register(authPlugin);
    
    // Register auth routes
    await app.register(authRoutes, { prefix: '/auth' });
    
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await cleanupDatabase();
  });

  describe('POST /auth/register', () => {
    it('should register a new user successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          username: 'testuser',
          password: STRONG_PASSWORD,
          confirmPassword: STRONG_PASSWORD,
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body.data.user.email).toBe('test@example.com');
      expect(body.data.user.username).toBe('testuser');
      expect(body.data.accessToken).toBeDefined();
      expect(body.data.refreshToken).toBeDefined();
    });

    it('should reject duplicate email', async () => {
      // Create first user
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          username: 'testuser1',
          password: STRONG_PASSWORD,
          confirmPassword: STRONG_PASSWORD,
        },
      });

      // Try to create second user with same email
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          username: 'testuser2',
          password: STRONG_PASSWORD,
          confirmPassword: STRONG_PASSWORD,
        },
      });

      expect(response.statusCode).toBe(409);
    });

    it('should validate required fields', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'invalid-email',
          username: '',
          password: '123',
          confirmPassword: '123',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    let testUserEmail: string;
    
    beforeEach(async () => {
      // Create unique test user for login tests
      const timestamp = Date.now();
      testUserEmail = `logintest${timestamp}@example.com`;
      
      await app.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: testUserEmail,
          username: `logintest${timestamp}`,
          password: STRONG_PASSWORD,
          confirmPassword: STRONG_PASSWORD,
        },
      });
    });

    it('should login with valid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: testUserEmail,
          password: STRONG_PASSWORD,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.user.email).toBe(testUserEmail);
      expect(body.data.accessToken).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: testUserEmail,
          password: 'wrongpassword',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });
});