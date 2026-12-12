import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { Role } from '../../src/generated/prisma/client';
import { errorHandler } from '../../src/middleware/error-handler';
import { requireRole } from '../../src/middleware/require-role';

/**
 * requireRole is tested on its own small app: a stub stands in for authenticate,
 * so these tests depend only on the role rule, not on JWTs or the database.
 */
function appWithUser(role: Role | null) {
  const app = express();
  const fakeAuthenticate: RequestHandler = (req, _res, next) => {
    if (role) req.user = { id: 'user-1', role };
    next();
  };
  app.get('/admin-only', fakeAuthenticate, requireRole('ADMIN'), (_req, res) => {
    res.json({ ok: true });
  });
  app.use(errorHandler);
  return app;
}

describe('requireRole("ADMIN")', () => {
  it('lets an ADMIN through', async () => {
    const res = await request(appWithUser('ADMIN')).get('/admin-only');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  it('refuses a USER with 403', async () => {
    const res = await request(appWithUser('USER')).get('/admin-only');

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('refuses an unauthenticated request with 401', async () => {
    const res = await request(appWithUser(null)).get('/admin-only');

    expect(res.status).toBe(401);
  });
});
