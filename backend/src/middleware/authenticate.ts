import type { RequestHandler } from 'express';
import { UnauthorizedError } from '../errors/app-error';
import type { UserRepository } from '../modules/users/user.repository';
import type { TokenService } from '../security/token-service';

const BEARER_PREFIX = 'Bearer ';

/**
 * Requires a valid "Authorization: Bearer <jwt>" header and attaches the user to req.user.
 * The user is re-read from the database, so a deleted account or a changed role takes
 * effect immediately instead of when the token expires.
 */
export function createAuthenticate(tokens: TokenService, users: UserRepository): RequestHandler {
  return async (req, _res, next) => {
    const header = req.get('Authorization');
    if (!header?.startsWith(BEARER_PREFIX)) {
      throw new UnauthorizedError();
    }

    const token = header.slice(BEARER_PREFIX.length).trim();
    if (!token) throw new UnauthorizedError();

    const { userId } = tokens.verify(token);
    const user = await users.findById(userId);
    if (!user) throw new UnauthorizedError('Account no longer exists');

    req.user = { id: user.id, role: user.role };
    next();
  };
}
