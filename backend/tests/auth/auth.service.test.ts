import { describe, expect, it } from 'vitest';
import { ConflictError } from '../../src/errors/app-error';
import { Prisma } from '../../src/generated/prisma/client';
import { AuthService } from '../../src/modules/auth/auth.service';
import type { UserRepository } from '../../src/modules/users/user.repository';
import type { PasswordHasher } from '../../src/security/password-hasher';
import type { TokenService } from '../../src/security/token-service';

/** Unit tests for rules that are hard to trigger through HTTP, using in-memory fakes. */

const hasher: PasswordHasher = {
  hash: async (plain) => `hashed:${plain}`,
  verify: async (plain, hash) => hash === `hashed:${plain}`,
};

const tokens: TokenService = {
  sign: () => 'token',
  verify: () => ({ userId: 'user-1', role: 'USER' }),
};

describe('AuthService.register', () => {
  it('reports a duplicate email when the database unique index rejects a racing sign-up', async () => {
    // Both sign-ups passed the "email free?" check; the database rejects the second insert.
    const users: UserRepository = {
      findById: async () => null,
      findByEmail: async () => null,
      create: async () => {
        throw new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: Prisma.prismaVersion.client,
        });
      },
    };
    const service = new AuthService(users, hasher, tokens);

    await expect(
      service.register({ name: 'Asha', email: 'asha@example.com', password: 'Sup3rSecret!' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('does not hide unexpected database errors', async () => {
    const failure = new Error('connection lost');
    const users: UserRepository = {
      findById: async () => null,
      findByEmail: async () => null,
      create: async () => {
        throw failure;
      },
    };
    const service = new AuthService(users, hasher, tokens);

    await expect(
      service.register({ name: 'Asha', email: 'asha@example.com', password: 'Sup3rSecret!' }),
    ).rejects.toBe(failure);
  });
});
