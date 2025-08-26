import Fastify from 'fastify';
import { uploadRoutes } from '../src/routes/upload';
import { authPlugin } from '../src/plugins/auth';
import { prisma, cleanupDatabase } from './setup';
import { generateToken } from '../src/utils/jwt';
import * as fs from 'fs';
import * as path from 'path';

describe('Upload Routes', () => {
  let app: any;
  let authToken: string;
  let userId: string;

  beforeAll(async () => {
    app = Fastify();
    await app.register(import('@fastify/multipart'));
    await app.register(authPlugin);
    await app.register(uploadRoutes, { prefix: '/api/upload' });
    await app.ready();

    // Ensure uploads directory exists
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up data
    await cleanupDatabase();

    // Create test user
    const user = await prisma.user.create({
      data: {
        email: 'test@example.com',
        username: 'testuser',
        passwordHash: 'hashedpassword',
      },
    });
    userId = user.id;
    authToken = generateToken({ id: user.id, email: user.email, username: user.username });
  });

  describe('POST /api/upload/avatar', () => {
    it('should upload avatar successfully', async () => {
      // Create a test image buffer
      const testImageBuffer = Buffer.from('fake-image-data');
      
      const form = new FormData();
      const blob = new Blob([testImageBuffer], { type: 'image/jpeg' });
      form.append('avatar', blob, 'test-avatar.jpg');

      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/avatar',
        headers: {
          authorization: `Bearer ${authToken}`,
          ...form.getHeaders?.() || {},
        },
        payload: form,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.avatarUrl).toContain('/uploads/avatars/');
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/avatar',
        payload: {},
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /api/upload/content', () => {
    it('should upload content file successfully', async () => {
      // Create a test file buffer
      const testFileBuffer = Buffer.from('# Test Markdown\n\nThis is test content.');
      
      const form = new FormData();
      const blob = new Blob([testFileBuffer], { type: 'text/markdown' });
      form.append('file', blob, 'test-content.md');

      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/content',
        headers: {
          authorization: `Bearer ${authToken}`,
          ...form.getHeaders?.() || {},
        },
        payload: form,
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.fileUrl).toContain('/uploads/content/');
      expect(body.jobId).toBeDefined();
    });

    it('should validate file type', async () => {
      // Create an invalid file type
      const testFileBuffer = Buffer.from('invalid content');
      
      const form = new FormData();
      const blob = new Blob([testFileBuffer], { type: 'text/plain' });
      form.append('file', blob, 'test.txt');

      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/content',
        headers: {
          authorization: `Bearer ${authToken}`,
          ...form.getHeaders?.() || {},
        },
        payload: form,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('Invalid file type');
    });

    it('should validate file size', async () => {
      // Create a file that's too large (simulate with metadata)
      const testFileBuffer = Buffer.alloc(60 * 1024 * 1024); // 60MB
      
      const form = new FormData();
      const blob = new Blob([testFileBuffer], { type: 'application/pdf' });
      form.append('file', blob, 'large-file.pdf');

      const response = await app.inject({
        method: 'POST',
        url: '/api/upload/content',
        headers: {
          authorization: `Bearer ${authToken}`,
          ...form.getHeaders?.() || {},
        },
        payload: form,
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('File too large');
    });
  });

  describe('GET /api/upload/job/:jobId', () => {
    it('should return job status', async () => {
      // This would require a real job ID from the queue system
      // For now, we'll test the endpoint structure
      const response = await app.inject({
        method: 'GET',
        url: '/api/upload/job/fake-job-id',
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      // Should return 404 for non-existent job or job status
      expect([200, 404]).toContain(response.statusCode);
    });

    it('should require authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/upload/job/fake-job-id',
      });

      expect(response.statusCode).toBe(401);
    });
  });
});