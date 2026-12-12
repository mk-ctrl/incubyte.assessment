import { z } from 'zod';
import type { PrismaClient, User } from '../generated/prisma/client';
import { emailSchema, nameSchema, newPasswordSchema } from '../modules/auth/auth.schemas';
import type { PasswordHasher } from '../security/password-hasher';

/**
 * Creating the first admin. Registration always makes USER accounts, so the
 * only way to get an ADMIN is this seed, run by whoever operates the server.
 */

export interface AdminSeedConfig {
  name: string;
  email: string;
  password: string;
}

const adminSeedEnvSchema = z.object({
  ADMIN_NAME: nameSchema.default('Administrator'),
  ADMIN_EMAIL: emailSchema,
  ADMIN_PASSWORD: newPasswordSchema,
});

/** Reads ADMIN_NAME / ADMIN_EMAIL / ADMIN_PASSWORD, throwing a readable error if they are unusable. */
export function readAdminSeedConfig(env: Record<string, string | undefined>): AdminSeedConfig {
  const result = adminSeedEnvSchema.safeParse(env);
  if (!result.success) {
    const problems = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid admin seed settings - ${problems}`);
  }
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = result.data;
  return { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD };
}

/**
 * Ensures exactly one account with the configured email exists and is an ADMIN.
 * Safe to run repeatedly. An existing account is promoted but keeps its password,
 * so re-running the seed never silently resets someone's credentials.
 */
export async function seedAdmin(
  db: PrismaClient,
  hasher: PasswordHasher,
  config: AdminSeedConfig,
): Promise<User> {
  const existing = await db.user.findUnique({ where: { email: config.email } });
  if (existing) {
    return db.user.update({ where: { id: existing.id }, data: { role: 'ADMIN' } });
  }

  return db.user.create({
    data: {
      name: config.name,
      email: config.email,
      passwordHash: await hasher.hash(config.password),
      role: 'ADMIN',
    },
  });
}
