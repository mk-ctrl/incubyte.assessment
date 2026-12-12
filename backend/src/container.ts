import { env } from './config/env';
import { prisma } from './db/prisma';
import { createAuthenticate } from './middleware/authenticate';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { PrismaUserRepository } from './modules/users/user.repository';
import { BcryptPasswordHasher } from './security/password-hasher';
import { JwtTokenService } from './security/token-service';

/**
 * Composition root: the one place where concrete implementations are chosen
 * and wired together. Everything else receives its dependencies.
 */
export function buildContainer() {
  const users = new PrismaUserRepository(prisma);
  const hasher = new BcryptPasswordHasher(env.BCRYPT_ROUNDS);
  const tokens = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

  const authService = new AuthService(users, hasher, tokens);

  return {
    authenticate: createAuthenticate(tokens, users),
    authController: new AuthController(authService),
  };
}

export type Container = ReturnType<typeof buildContainer>;
