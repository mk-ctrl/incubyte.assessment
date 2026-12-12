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

  describe('with an email that is already registered', () => {
    it('rejects the second registration with 409', async () => {
      await request(app).post('/api/auth/register').send(validBody);

      const res = await request(app).post('/api/auth/register').send(validBody);

      expect(res.status).toBe(409);
      expect(res.body.error).toMatchObject({
        code: 'CONFLICT',
        message: 'An account with this email already exists',
      });
      expect(await prisma.user.count()).toBe(1);
    });

    it('treats emails that differ only in letter case as the same account', async () => {
      await request(app).post('/api/auth/register').send(validBody);

      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validBody, email: '  ASHA@Example.COM ' });

      expect(res.status).toBe(409);
      expect(await prisma.user.count()).toBe(1);
    });

    it('stores emails in lower case', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ ...validBody, email: 'Asha@Example.com' });

      expect(res.body.user.email).toBe('asha@example.com');
    });
  });

  describe('with invalid details', () => {
    it.each([
      ['name is missing', { email: validBody.email, password: validBody.password }],
      ['name is blank', { ...validBody, name: '   ' }],
      ['email is missing', { name: validBody.name, password: validBody.password }],
      ['email is not an email', { ...validBody, email: 'not-an-email' }],
      ['password is missing', { name: validBody.name, email: validBody.email }],
      ['password is shorter than 8 characters', { ...validBody, password: 'short1!' }],
      ['password is longer than 72 characters', { ...validBody, password: 'a'.repeat(73) }],
    ])('rejects the request when %s', async (_case, body) => {
      const res = await request(app).post('/api/auth/register').send(body);

      expect(res.status).toBe(400);
      expect(res.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: expect.any(String),
      });
      expect(await prisma.user.count()).toBe(0);
    });

    it('rejects malformed JSON with 400 instead of crashing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{"name": "broken"');

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('INVALID_JSON');
    });
  });
});
