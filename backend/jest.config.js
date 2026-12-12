/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  // Loads .env.test before any test file runs
  setupFiles: ['<rootDir>/tests/setup/env.ts'],
  // Tests share one real Postgres database, so run them one file at a time
  maxWorkers: 1,
  collectCoverageFrom: ['src/**/*.ts', '!src/generated/**', '!src/server.ts'],
  coverageReporters: ['text', 'text-summary', 'html'],
};
