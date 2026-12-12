import { describe, expect, it } from 'vitest';
import { prisma } from '../src/db/prisma';
import { createEvent, createUser } from './factories';

/** Guards the test infrastructure itself: real database, clean state per test. */
describe('test harness', () => {
  it('connects to the dedicated test database', async () => {
    const [row] = await prisma.$queryRaw<{ db: string }[]>`SELECT current_database() AS db`;
    expect(row?.db).toBe('tickets_test');
  });

  it('persists records created by the factories', async () => {
    await createUser();
    await createEvent();
    expect(await prisma.user.count()).toBe(1);
    expect(await prisma.event.count()).toBe(1);
  });

  it('starts every test with empty tables', async () => {
    expect(await prisma.user.count()).toBe(0);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects negative seats at the database level', async () => {
    await expect(createEvent({ seatsAvailable: -1 })).rejects.toThrow();
  });
});
