import { prisma } from "@/infra/db/prismaClient";
import type { EquipmentSlot, Item } from "@/modules/items/Item";
import type { ItemRepository } from "@/modules/items/ItemRepository";
import type { Prisma } from "@prisma/client";

type PrismaItem = Prisma.ItemGetPayload<{}>;

function mapItem(record: PrismaItem): Item {
  return {
    id: record.id,
    name: record.name,
    slot: record.slot as EquipmentSlot | string,
    isMembers: record.isMembers,
    tradeable: record.tradeable,
    icon: record.icon ?? null,
    price: record.price ?? null,
    priceUpdatedAt: record.priceUpdatedAt ?? null,
    stats: (record.stats as Item["stats"]) ?? {},
    requirements: (record.requirements as Item["requirements"]) ?? null,
  };
}

export class PrismaItemRepository implements ItemRepository {
  async getById(itemId: number): Promise<Item | null> {
    const item = await prisma.item.findUnique({ where: { id: itemId } });
    return item ? mapItem(item) : null;
  }

  async listAll(): Promise<Item[]> {
    const items = await prisma.item.findMany();
    return items.map(mapItem);
  }

  async getByIds(itemIds: number[]): Promise<Item[]> {
    if (itemIds.length === 0) return [];
    const items = await prisma.item.findMany({
      where: { id: { in: itemIds } },
    });
    return items.map(mapItem);
  }

  async upsertPrices(prices: Record<number, number>, fetchedAt: Date) {
    const entries = Object.entries(prices);
    for (const [idStr, price] of entries) {
      const id = Number(idStr);
      await prisma.item.update({
        where: { id },
        data: { price, priceUpdatedAt: fetchedAt },
      }).catch(() => {});
    }
  }

  async searchByName(name: string, limit = 20): Promise<Item[]> {
    const items = await prisma.item.findMany({
      where: { name: { contains: name, mode: "insensitive" } },
      take: limit,
      orderBy: { name: "asc" },
    });
    return items.map(mapItem);
  }

  async getBySlot(slot: EquipmentSlot | string): Promise<Item[]> {
    const items = await prisma.item.findMany({
      where: { slot },
      orderBy: { name: "asc" },
    });
    return items.map(mapItem);
  }
}
