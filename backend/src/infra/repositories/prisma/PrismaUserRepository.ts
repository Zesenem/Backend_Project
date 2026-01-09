import { prisma } from "@/infra/db/prismaClient";
import type { User } from "@/modules/users/User";
import type { UserRepository } from "@/modules/users/UserRepository";
import type { Prisma } from "@prisma/client";

type PrismaUser = Prisma.UserGetPayload<{}>;

function mapUser(record: PrismaUser): User {
  return {
    id: record.id,
    email: record.email,
    password: record.password,
    createdAt: record.createdAt,
    playerName: record.playerName ?? null,
  };
}

export class PrismaUserRepository implements UserRepository {
  async create(email: string, passwordHash: string): Promise<User> {
    const user = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
      },
    });
    return mapUser(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await prisma.user.findUnique({ where: { email } });
    return user ? mapUser(user) : null;
  }

  async findById(id: string): Promise<User | null> {
    const user = await prisma.user.findUnique({ where: { id } });
    return user ? mapUser(user) : null;
  }

  async updatePlayerName(id: string, playerName: string | null): Promise<User> {
    const user = await prisma.user.update({
      where: { id },
      data: { playerName },
    });
    return mapUser(user);
  }
}
