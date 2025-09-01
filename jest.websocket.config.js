module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/websocket-standalone.test.ts'],
  transform: {
    '^.+\\.ts$': 'ts-jest',
  },
  testTimeout: 15000,
  maxWorkers: 1,
  forceExit: true,
  detectOpenHandles: false,
  // Don't use the setup file that imports the server
  setupFilesAfterEnv: [],
};