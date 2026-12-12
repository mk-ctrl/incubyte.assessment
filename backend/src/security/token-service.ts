import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '../generated/prisma/client';

/** What a signed access token carries about the user. */
export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

/** Issues access tokens. An interface so services do not depend on the JWT library. */
export interface TokenService {
  sign(payload: AuthTokenPayload): string;
}

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign({ userId, role }: AuthTokenPayload): string {
    return jwt.sign({ role }, this.secret, {
      subject: userId,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }
}
