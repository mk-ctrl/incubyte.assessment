import { defineConfig } from 'vitest/config';

/** Tests always run against the separate tickets_test database, never dev data. */
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://tickets:tickets@localhost:5433/tickets_test';

export default defineConfig({
  test: {
    environment: 'node',
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: 'test-only-secret-that-is-at-least-32-chars',
      // Fewest bcrypt rounds allowed, so hashing does not slow the suite down.
      BCRYPT_ROUNDS: '4',
    },
    globalSetup: ['./tests/global-setup.ts'],
    setupFiles: ['./tests/setup.ts'],
    // One shared database: run test files one at a time so they cannot interfere.
    fileParallelism: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/server.ts'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
