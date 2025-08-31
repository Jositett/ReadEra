import { FastifyInstance } from "fastify";
import { createTestApp, createTestUser, createTestContent, cleanupDatabase, prisma } from "./setup";

describe("Reading Routes", () => {
  let app: FastifyInstance;
  let testUser: any;
  let testContent: any;
  let authToken: string;

  beforeAll(async () => {
    await cleanupDatabase();
    app = await createTestApp();
    
    // Register and login to get auth token
    const registerResponse = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: {
        email: "test@example.com",
        username: "testuser",
        password: "MyStr0ng!Pass",
        confirmPassword: "MyStr0ng!Pass",
      },
    });
    
    const registerData = JSON.parse(registerResponse.body);
    testUser = registerData.data.user;
    authToken = registerData.data.accessToken;
    
    // Create test content
    testContent = await createTestContent(testUser.id);
  });

  afterAll(async () => {
    await app.close();
  });

  describe("GET /api/content/read/:id", () => {
    it("should get content for reading with authentication", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/content/read/${testContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(testContent.id);
      expect(data.content.title).toBe(testContent.title);
      expect(data.content.content).toBeDefined();
      expect(data.content.author).toBeDefined();
      expect(data.message).toBe("Content retrieved for reading");
    });

    it("should get content for reading without authentication for published content", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/content/read/${testContent.id}`,
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(testContent.id);
    });

    it("should return 404 for non-existent content", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/content/read/non-existent-id",
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(false);
      expect(data.message).toBe("Content not found");
    });
  });

  describe("GET /api/content/detail/:id", () => {
    it("should get content details with type-specific data", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/content/detail/${testContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content).toBeDefined();
      expect(data.content.id).toBe(testContent.id);
      expect(data.content._count).toBeDefined();
      expect(data.message).toBe("Content details retrieved successfully");
    });

    it("should return 404 for non-existent content detail", async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/content/detail/non-existent-id",
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(404);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(false);
      expect(data.message).toBe("Content not found");
    });
  });

  describe("Book-specific reading", () => {
    let bookContent: any;

    beforeAll(async () => {
      // Create a book with chapters
      bookContent = await createTestContent(testUser.id, {
        contentType: "BOOK",
        title: "Test Book with Chapters"
      });

      // Create test chapters
      await prisma.chapter.createMany({
        data: [
          {
            contentId: bookContent.id,
            title: "Chapter 1: Introduction",
            slug: "chapter-1-introduction",
            body: "<p>This is the first chapter content.</p>",
            order: 1,
            metadata: {}
          },
          {
            contentId: bookContent.id,
            title: "Chapter 2: Getting Started",
            slug: "chapter-2-getting-started", 
            body: "<p>This is the second chapter content.</p>",
            order: 2,
            metadata: {}
          }
        ]
      });
    });

    it("should include chapters when reading a book", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/content/read/${bookContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.content.chapters).toBeDefined();
      expect(data.content.chapters).toHaveLength(2);
      expect(data.content.chapters[0].title).toBe("Chapter 1: Introduction");
      expect(data.content.chapters[1].title).toBe("Chapter 2: Getting Started");
    });

    it("should get chapters separately", async () => {
      const response = await app.inject({
        method: "GET",
        url: `/api/chapters/content/${bookContent.id}`,
        headers: {
          authorization: `Bearer ${authToken}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.body);
      expect(data.success).toBe(true);
      expect(data.data).toHaveLength(2);
      expect(data.data[0].body).toBeDefined();
      expect(data.data[0].wordCount).toBeDefined();
      expect(data.data[0].readingTime).toBeDefined();
    });
  });
});