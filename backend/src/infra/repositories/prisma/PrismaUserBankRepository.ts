import { prisma } from "@/infra/db/prismaClient";
import type { UserBankRepository } from "@/modules/bank/UserBankRepository";
import type { UpsertBankItemInput, UserBankItem } from "@/modules/bank/UserBankItem";
import type { Item } from "@/modules/items/Item";
import type { Prisma } from "@prisma/client";

type PrismaBankItem = Prisma.UserBankItemGetPayload<{ include: { item: true } }>;

function mapBankItem(record: PrismaBankItem): UserBankItem {
  const mapped: UserBankItem = {
    id: record.id,
    userId: record.userId,
    itemId: record.itemId,
    quantity: record.quantity,
  };

  if (record.item) {
    mapped.item = {
      id: record.item.id,
      name: record.item.name,
      slot: record.item.slot,
      isMembers: record.item.isMembers,
      tradeable: record.item.tradeable,
      stats: (record.item.stats as Item["stats"]) ?? {},
      requirements: (record.item.requirements as Item["requirements"]) ?? null,
    };
  }

  return mapped;
}

export class PrismaUserBankRepository implements UserBankRepository {
  async listByUser(userId: string): Promise<UserBankItem[]> {
    const bankItems = await prisma.userBankItem.findMany({
      where: { userId },
      include: { item: true },
      orderBy: { item: { name: "asc" } },
    });
    return bankItems.map(mapBankItem);
  }

  async upsert(input: UpsertBankItemInput): Promise<UserBankItem> {
    const record = await prisma.userBankItem.upsert({
      where: {
        userId_itemId: {
          userId: input.userId,
          itemId: input.itemId,
        },
      },
      update: { quantity: input.quantity },
      create: {
        userId: input.userId,
        itemId: input.itemId,
        quantity: input.quantity,
      },
      include: { item: true },
    });

    return mapBankItem(record);
  }

  async remove(userId: string, itemId: number): Promise<void> {
    await prisma.userBankItem.delete({
      where: {
        userId_itemId: {
          userId,
          itemId,
        },
      },
    });
  }

  async replaceAll(userId: string, entries: { itemId: number; quantity: number }[]): Promise<void> {
    await prisma.$transaction([
      prisma.userBankItem.deleteMany({ where: { userId } }),
      ...(entries.length > 0
        ? [
            prisma.userBankItem.createMany({
              data: entries.map((entry) => ({
                userId,
                itemId: entry.itemId,
                quantity: entry.quantity,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);
  }
}
