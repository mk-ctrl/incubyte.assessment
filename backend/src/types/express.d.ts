import type { Role } from '../generated/prisma/client';

/** The signed-in user, attached to the request by the authenticate middleware. */
export interface AuthenticatedUser {
  id: string;
  role: Role;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
