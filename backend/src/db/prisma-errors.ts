import { Prisma } from '../generated/prisma/client';

/**
 * True when a write failed because a unique constraint was violated (Prisma code P2002).
 * Used as the last line of defence when two requests race past an "already exists" check.
 */
export function isUniqueViolation(err: unknown): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
}
