/**
 * Creates (or promotes) the admin account from ADMIN_* variables in .env.
 * Run with: npm run seed
 */
import { env } from '../src/config/env';
import { prisma } from '../src/db/prisma';
import { BcryptPasswordHasher } from '../src/security/password-hasher';
import { readAdminSeedConfig, seedAdmin } from '../src/seed/seed-admin';

async function main(): Promise<void> {
  const config = readAdminSeedConfig(process.env);
  const admin = await seedAdmin(prisma, new BcryptPasswordHasher(env.BCRYPT_ROUNDS), config);
  console.log(`Admin ready: ${admin.email}`);
}

main()
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
