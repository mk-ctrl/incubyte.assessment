import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/app-error';
import type { Role } from '../generated/prisma/client';

/** What a signed access token carries about the user. */
export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

/** Issues and checks access tokens. An interface so services do not depend on the JWT library. */
export interface TokenService {
  sign(payload: AuthTokenPayload): string;
  /** Returns the payload of a valid token; throws UnauthorizedError otherwise. */
  verify(token: string): AuthTokenPayload;
}

const ALGORITHM = 'HS256';

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign({ userId, role }: AuthTokenPayload): string {
    return jwt.sign({ role }, this.secret, {
      algorithm: ALGORITHM,
      subject: userId,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  verify(token: string): AuthTokenPayload {
    try {
      // Pin the algorithm so a token cannot choose a weaker one (e.g. "none").
      const decoded = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
      if (typeof decoded === 'string' || !decoded.sub) {
        throw new UnauthorizedError('Invalid token');
      }
      return { userId: decoded.sub, role: decoded.role as Role };
    } catch (err) {
      if (err instanceof jwt.TokenExpiredError) {
        throw new UnauthorizedError('Session expired, please log in again');
      }
      if (err instanceof UnauthorizedError) throw err;
      throw new UnauthorizedError('Invalid token');
    }
  }
}
