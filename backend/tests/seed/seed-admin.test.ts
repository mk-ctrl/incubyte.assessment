import bcrypt from 'bcryptjs';
import { describe, expect, it } from 'vitest';
import { prisma } from '../../src/db/prisma';
import { BcryptPasswordHasher } from '../../src/security/password-hasher';
import { readAdminSeedConfig, seedAdmin } from '../../src/seed/seed-admin';
import { createUser } from '../factories';

const hasher = new BcryptPasswordHasher(4);
const config = { name: 'Site Admin', email: 'admin@example.com', password: 'Adm1nPassword!' };

describe('seedAdmin', () => {
  it('creates an ADMIN account with a hashed password', async () => {
    await seedAdmin(prisma, hasher, config);

    const admin = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@example.com' } });
    expect(admin.role).toBe('ADMIN');
    expect(admin.name).toBe('Site Admin');
    expect(await bcrypt.compare(config.password, admin.passwordHash)).toBe(true);
  });

  it('is safe to run twice: no duplicate account', async () => {
    await seedAdmin(prisma, hasher, config);
    await seedAdmin(prisma, hasher, config);

    expect(await prisma.user.count()).toBe(1);
  });

  it('promotes an existing USER with that email to ADMIN without changing their password', async () => {
    const existing = await createUser({ email: 'admin@example.com', password: 'OriginalPass1!' });

    await seedAdmin(prisma, hasher, config);

    const admin = await prisma.user.findUniqueOrThrow({ where: { id: existing.id } });
    expect(admin.role).toBe('ADMIN');
    expect(await bcrypt.compare('OriginalPass1!', admin.passwordHash)).toBe(true);
  });
});

describe('readAdminSeedConfig', () => {
  it('reads and normalises the admin details from environment variables', () => {
    const result = readAdminSeedConfig({
      ADMIN_EMAIL: '  Admin@Example.com ',
      ADMIN_PASSWORD: 'Adm1nPassword!',
      ADMIN_NAME: 'Site Admin',
    });

    expect(result).toEqual({ name: 'Site Admin', email: 'admin@example.com', password: 'Adm1nPassword!' });
  });

  it('defaults the name to "Administrator"', () => {
    const result = readAdminSeedConfig({ ADMIN_EMAIL: 'a@example.com', ADMIN_PASSWORD: 'Adm1nPassword!' });

    expect(result.name).toBe('Administrator');
  });

  it.each([
    ['ADMIN_EMAIL is missing', { ADMIN_PASSWORD: 'Adm1nPassword!' }],
    ['ADMIN_EMAIL is invalid', { ADMIN_EMAIL: 'nope', ADMIN_PASSWORD: 'Adm1nPassword!' }],
    ['ADMIN_PASSWORD is missing', { ADMIN_EMAIL: 'a@example.com' }],
    ['ADMIN_PASSWORD is too short', { ADMIN_EMAIL: 'a@example.com', ADMIN_PASSWORD: 'short' }],
  ])('fails with a clear error when %s', (_case, env) => {
    expect(() => readAdminSeedConfig(env)).toThrow(/ADMIN_/);
  });
});
