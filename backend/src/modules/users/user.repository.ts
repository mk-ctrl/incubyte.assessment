import type { PrismaClient, User } from '../../generated/prisma/client';

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
}

/** Data access for users. Services depend on this interface, not on Prisma. */
export interface UserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  create(data: NewUser): Promise<User>;
}

export class PrismaUserRepository implements UserRepository {
  constructor(private readonly db: PrismaClient) {}

  findById(id: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { id } });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  create(data: NewUser): Promise<User> {
    return this.db.user.create({ data });
  }
}
