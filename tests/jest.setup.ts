import { cleanupDatabase } from './setup';

// Global test setup
beforeAll(async () => {
  // Clean database before all tests
  await cleanupDatabase();
});

afterAll(async () => {
  // Clean database after all tests
  await cleanupDatabase();
});