import express, { type Express } from 'express';
import { buildContainer, type Container } from './container';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { authRoutes } from './modules/auth/auth.routes';

/**
 * Builds the Express application without starting a server,
 * so tests can drive it directly through Supertest.
 */
export function createApp(container: Container = buildContainer()): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes(container.authController, container.authenticate));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
