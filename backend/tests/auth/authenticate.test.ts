import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { createAdmin, createUser } from '../factories';
import { bearer, tokenFor } from '../helpers/auth';

const app = createApp();

/** GET /api/auth/me is the simplest protected route, so it exercises the authenticate middleware. */
describe('authentication on protected routes (GET /api/auth/me)', () => {
  it('returns the current user for a valid token', async () => {
    const user = await createUser({ email: 'meera@example.com' });

    const res = await request(app).get('/api/auth/me').set('Authorization', bearer(user));

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: user.id, email: 'meera@example.com', role: 'USER' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('reflects the role stored in the database', async () => {
    const admin = await createAdmin();

    const res = await request(app).get('/api/auth/me').set('Authorization', bearer(admin));

    expect(res.body.user.role).toBe('ADMIN');
  });

  it('rejects a request without a token', async () => {
    const res = await request(app).get('/api/auth/me');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it.each([
    ['the scheme is not Bearer', (token: string) => `Basic ${token}`],
    ['the token is garbage', () => 'Bearer not.a.jwt'],
    ['the Bearer value is empty', () => 'Bearer '],
  ])('rejects the request when %s', async (_case, header) => {
    const user = await createUser();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', header(tokenFor(user)));

    expect(res.status).toBe(401);
  });

  it('rejects a token signed with a different secret', async () => {
    const user = await createUser();
    const forged = jwt.sign({ role: 'ADMIN' }, 'some-other-secret-that-is-32-chars-long', {
      subject: user.id,
    });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const user = await createUser();
    const expired = tokenFor(user, { expiresIn: -10 });

    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Session expired, please log in again');
  });

  it('rejects a token for a user that no longer exists', async () => {
    const user = await createUser();
    const header = bearer(user);
    await prisma.user.delete({ where: { id: user.id } });

    const res = await request(app).get('/api/auth/me').set('Authorization', header);

    expect(res.status).toBe(401);
  });
});
