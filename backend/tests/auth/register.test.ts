import bcrypt from 'bcryptjs';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';

const app = createApp();

const validBody = {
  name: 'Asha Rao',
  email: 'asha@example.com',
  password: 'Sup3rSecret!',
};

describe('POST /api/auth/register', () => {
  describe('with valid details', () => {
    it('creates the account and returns the user with a token', async () => {
      const res = await request(app).post('/api/auth/register').send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.user).toMatchObject({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'USER',
      });
      expect(res.body.token).toEqual(expect.any(String));
    });

    it('never returns the password or its hash', async () => {
      const res = await request(app).post('/api/auth/register').send(validBody);

      expect(JSON.stringify(res.body)).not.toContain(validBody.password);
      expect(res.body.user).not.toHaveProperty('passwordHash');
      expect(res.body.user).not.toHaveProperty('password');
    });

    it('stores the password hashed, not in plain text', async () => {
      await request(app).post('/api/auth/register').send(validBody);

      const stored = await prisma.user.findUniqueOrThrow({ where: { email: validBody.email } });
      expect(stored.passwordHash).not.toBe(validBody.password);
      expect(await bcrypt.compare(validBody.password, stored.passwordHash)).toBe(true);
    });

    it('always creates a USER, even if the request asks for ADMIN', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validBody, role: 'ADMIN' });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });
  });
});
