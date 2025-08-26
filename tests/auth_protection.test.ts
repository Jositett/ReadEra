/// <reference types="jest" />

import Fastify from 'fastify';
import authPlugin, { authPlugin as namedAuthPlugin } from '../src/plugins/auth';
import { userRoutes } from '../src/routes/users';
import { prisma } from './setup';

describe('Protected endpoints - authentication enforcement', () => {
  let app: any;

  beforeAll(async () => {
    app = Fastify();
    // register the auth plugin (default export is fastify-plugin wrapped)
    await app.register(authPlugin);
    // register user routes under the same prefix used by the server
    await app.register(userRoutes, { prefix: '/api/users' });
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up in correct order due to foreign key constraints
    await prisma.contentTag.deleteMany();
    await prisma.highlight.deleteMany();
    await prisma.readingProgress.deleteMany();
    await prisma.follow.deleteMany();
    await prisma.subscription.deleteMany();
    await prisma.content.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tag.deleteMany();
  });

  it('GET /api/users/me should return 401 when no Authorization header is present', async () => {
    const response = await app.inject({ method: 'GET', url: '/api/users/me' });
    expect(response.statusCode).toBe(401);
    const body = JSON.parse(response.body);
    expect(body.message).toMatch(/Missing or invalid authorization header/i);
  });

  it('GET /api/users/me should return 401 for an invalid token', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/users/me',
      headers: { Authorization: 'Bearer invalid' },
    });

    expect(response.statusCode).toBe(401);
    const body = JSON.parse(response.body);
    expect(body.message).toMatch(/Invalid or expired token/i);
  });
});
