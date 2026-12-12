import { isUniqueViolation } from '../../db/prisma-errors';
import { ConflictError, UnauthorizedError } from '../../errors/app-error';
import type { User } from '../../generated/prisma/client';
import type { PasswordHasher } from '../../security/password-hasher';
import type { TokenService } from '../../security/token-service';
import { toPublicUser, type PublicUser } from '../users/public-user';
import type { UserRepository } from '../users/user.repository';

const EMAIL_TAKEN = 'An account with this email already exists';
const INVALID_CREDENTIALS = 'Invalid email or password';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/** Account creation and sign-in rules. Knows nothing about HTTP or the database. */
export class AuthService {
  /** Hash compared against when an email is unknown, so failed logins take the same time. */
  private dummyHashPromise?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Creates a normal USER account. Role is never taken from the request. */
  async register({ name, email, password }: RegisterInput): Promise<AuthResult> {
    if (await this.users.findByEmail(email)) {
      throw new ConflictError(EMAIL_TAKEN);
    }

    const passwordHash = await this.hasher.hash(password);
    try {
      const user = await this.users.create({ name, email, passwordHash });
      return this.issueTokenFor(user);
    } catch (err) {
      // Two sign-ups with the same email can both pass the check above; the DB unique index decides.
      if (isUniqueViolation(err)) throw new ConflictError(EMAIL_TAKEN);
      throw err;
    }
  }

  /**
   * Signs a user in. A wrong password and an unknown email get the same error,
   * and both run a hash comparison, so neither the message nor the timing reveals
   * which emails have accounts.
   */
  async login({ email, password }: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(email);
    const hashToCheck = user?.passwordHash ?? (await this.dummyHash());
    const passwordMatches = await this.hasher.verify(password, hashToCheck);

    if (!user || !passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }
    return this.issueTokenFor(user);
  }

  /** The signed-in user's public profile. */
  async currentUser(userId: string): Promise<PublicUser> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError('Account no longer exists');
    return toPublicUser(user);
  }

  private dummyHash(): Promise<string> {
    this.dummyHashPromise ??= this.hasher.hash('not-a-real-password');
    return this.dummyHashPromise;
  }

  private issueTokenFor(user: User): AuthResult {
    return {
      user: toPublicUser(user),
      token: this.tokens.sign({ userId: user.id, role: user.role }),
    };
  }
}
