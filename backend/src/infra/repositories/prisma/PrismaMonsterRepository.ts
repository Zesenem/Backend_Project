import { prisma } from "@/infra/db/prismaClient";
import type { Monster } from "@/modules/monsters/Monster";
import type { MonsterRepository } from "@/modules/monsters/MonsterRepository";
import type { Prisma } from "@prisma/client";

type PrismaMonster = Prisma.MonsterGetPayload<{}>;

function mapMonster(record: PrismaMonster): Monster {
  return {
    id: record.id,
    name: record.name,
    combatLvl: record.combatLvl,
    stats: record.stats as unknown as Monster["stats"],
  };
}

export class PrismaMonsterRepository implements MonsterRepository {
  async getById(monsterId: number): Promise<Monster | null> {
    const monster = await prisma.monster.findUnique({ where: { id: monsterId } });
    return monster ? mapMonster(monster) : null;
  }

  async listAll(): Promise<Monster[]> {
    const monsters = await prisma.monster.findMany({ orderBy: { name: "asc" } });
    return monsters.map(mapMonster);
  }

  async searchByName(name: string, limit = 20): Promise<Monster[]> {
    const monsters = await prisma.monster.findMany({
      where: { name: { contains: name, mode: "insensitive" } },
      take: limit,
      orderBy: { name: "asc" },
    });
    return monsters.map(mapMonster);
  }
}
