import type { PrismaClient, User } from '../../generated/prisma/client';

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
}

/** Data access for users. Services depend on this interface, not on Prisma. */
export interface UserRepository {
  create(data: NewUser): Promise<User>;
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  create(data: NewUser): Promise<User> {
    return this.db.user.create({ data });
  }
}
