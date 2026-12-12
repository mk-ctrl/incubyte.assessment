import express, { type Express } from 'express';

/**
 * Builds the Express application without starting a server,
 * so tests can drive it directly through Supertest.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  return app;
}
