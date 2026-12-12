import { afterAll, beforeEach } from 'vitest';
import { prisma } from '../src/db/prisma';

/** Every test starts from an empty database. */
beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "notifications", "bookings", "events", "users" RESTART IDENTITY CASCADE',
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});
