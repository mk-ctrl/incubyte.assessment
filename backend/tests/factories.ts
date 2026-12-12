import bcrypt from 'bcryptjs';
import { prisma } from '../src/db/prisma';
import type { EventCategory, Role } from '../src/generated/prisma/client';

/** Test data builders. Each accepts overrides so a test states only what it cares about. */

let sequence = 0;
const next = () => ++sequence;

export const TEST_PASSWORD = 'Password123!';

export async function createUser(
  overrides: Partial<{ name: string; email: string; password: string; role: Role }> = {},
) {
  const n = next();
  return prisma.user.create({
    data: {
      name: overrides.name ?? `User ${n}`,
      email: overrides.email ?? `user${n}@example.com`,
      passwordHash: await bcrypt.hash(overrides.password ?? TEST_PASSWORD, 4),
      role: overrides.role ?? 'USER',
    },
  });
}

export function createAdmin(overrides: Partial<{ name: string; email: string; password: string }> = {}) {
  return createUser({ ...overrides, role: 'ADMIN' });
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysFromNow(days: number): Date {
  return new Date(Date.now() + days * DAY_MS);
}

export function createEvent(
  overrides: Partial<{
    code: string;
    name: string;
    venue: string;
    category: EventCategory;
    startsAt: Date;
    ticketPrice: number;
    seatsAvailable: number;
    deletedAt: Date | null;
  }> = {},
) {
  const n = next();
  return prisma.event.create({
    data: {
      code: overrides.code ?? `EVT-${n}`,
      name: overrides.name ?? `Event ${n}`,
      venue: overrides.venue ?? 'Main Arena',
      category: overrides.category ?? 'CONCERT',
      startsAt: overrides.startsAt ?? daysFromNow(30),
      ticketPrice: overrides.ticketPrice ?? 50,
      seatsAvailable: overrides.seatsAvailable ?? 100,
      deletedAt: overrides.deletedAt ?? null,
    },
  });
}
