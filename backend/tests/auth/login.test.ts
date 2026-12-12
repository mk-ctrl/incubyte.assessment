import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { createUser, TEST_PASSWORD } from '../factories';

const app = createApp();
const INVALID_CREDENTIALS = 'Invalid email or password';

describe('POST /api/auth/login', () => {
  let userId: string;

  beforeEach(async () => {
    const user = await createUser({ email: 'ravi@example.com' });
    userId = user.id;
  });

  it('returns a token and the user for correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ravi@example.com', password: TEST_PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: userId, email: 'ravi@example.com', role: 'USER' });
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('issues a signed JWT identifying the user and their role', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ravi@example.com', password: TEST_PASSWORD });

    const payload = jwt.verify(res.body.token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
    expect(payload.sub).toBe(userId);
    expect(payload.role).toBe('USER');
    expect(payload.exp).toBeGreaterThan(Date.now() / 1000);
  });

  it('accepts the email in any letter case', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: ' RAVI@Example.com ', password: TEST_PASSWORD });

    expect(res.status).toBe(200);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ravi@example.com', password: 'WrongPassword1!' });

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: 'UNAUTHORIZED', message: INVALID_CREDENTIALS });
    expect(res.body).not.toHaveProperty('token');
  });

  it('rejects an unknown email with the same 401, so accounts cannot be discovered', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: TEST_PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.error).toEqual({ code: 'UNAUTHORIZED', message: INVALID_CREDENTIALS });
  });

  it.each([
    ['email is missing', { password: TEST_PASSWORD }],
    ['password is missing', { email: 'ravi@example.com' }],
    ['email is not an email', { email: 'ravi', password: TEST_PASSWORD }],
  ])('rejects the request with 400 when %s', async (_case, body) => {
    const res = await request(app).post('/api/auth/login').send(body);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
