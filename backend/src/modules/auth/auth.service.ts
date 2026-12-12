import type { PasswordHasher } from '../../security/password-hasher';
import type { TokenService } from '../../security/token-service';
import { toPublicUser, type PublicUser } from '../users/public-user';
import type { UserRepository } from '../users/user.repository';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

/** Account creation and sign-in rules. Knows nothing about HTTP or the database. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Creates a normal USER account. Role is never taken from the request. */
  async register({ name, email, password }: RegisterInput): Promise<AuthResult> {
    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash });
    return this.issue(user);
  }

  private issue(user: Parameters<typeof toPublicUser>[0]): AuthResult {
    return {
      user: toPublicUser(user),
      token: this.tokens.sign({ userId: user.id, role: user.role }),
    };
  }
}
