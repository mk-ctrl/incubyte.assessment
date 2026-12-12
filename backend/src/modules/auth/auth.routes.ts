import { Router, type RequestHandler } from 'express';
import { validateBody } from '../../middleware/validate';
import type { AuthController } from './auth.controller';
import { loginSchema, registerSchema } from './auth.schemas';

export function authRoutes(controller: AuthController, authenticate: RequestHandler): Router {
  const router = Router();
  router.post('/register', validateBody(registerSchema), controller.register);
  router.post('/login', validateBody(loginSchema), controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
}
