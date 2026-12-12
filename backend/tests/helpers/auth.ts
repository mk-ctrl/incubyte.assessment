import jwt from 'jsonwebtoken';
import type { User } from '../../src/generated/prisma/client';

const secret = () => process.env.JWT_SECRET as string;

/** A valid token for the given user, signed the same way the API signs them. */
export function tokenFor(user: Pick<User, 'id' | 'role'>, options: jwt.SignOptions = {}): string {
  return jwt.sign({ role: user.role }, secret(), { subject: user.id, expiresIn: '1h', ...options });
}

/** Authorization header value for the given user. */
export function bearer(user: Pick<User, 'id' | 'role'>): string {
  return `Bearer ${tokenFor(user)}`;
}
