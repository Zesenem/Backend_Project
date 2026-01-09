import { describe, it, expect, vi, beforeEach } from "vitest";
import { PrismaItemRepository } from "@/infra/repositories/prisma/PrismaItemRepository";
import { PrismaMonsterRepository } from "@/infra/repositories/prisma/PrismaMonsterRepository";
import { PrismaUserBankRepository } from "@/infra/repositories/prisma/PrismaUserBankRepository";

const mockPrisma = vi.hoisted(() => ({
  item: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
  },
  monster: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
  userBankItem: {
    findMany: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    createMany: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock("@/infra/db/prismaClient", () => ({
  prisma: mockPrisma,
}));

describe("Prisma repositories mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockPrisma.item.findMany.mockResolvedValue([]);
    mockPrisma.monster.findMany.mockResolvedValue([]);
    mockPrisma.userBankItem.findMany.mockResolvedValue([]);
  });

  it("maps item records with stats and requirements", async () => {
    mockPrisma.item.findUnique.mockResolvedValue({
      id: 4151,
      name: "Abyssal whip",
      slot: "weapon",
      isMembers: true,
      tradeable: true,
      stats: { attack_slash: 82, attack_speed: 4 },
      requirements: { attack: 70 },
    });

    const repo = new PrismaItemRepository();
    const item = await repo.getById(4151);

    expect(item?.name).toBe("Abyssal whip");
    expect(item?.stats.attack_slash).toBe(82);
    expect(item?.requirements?.attack).toBe(70);
  });

  it("maps monsters from prisma records", async () => {
    mockPrisma.monster.findMany.mockResolvedValue([
      {
        id: 1,
        name: "Goblin",
        combatLvl: 2,
        stats: { defence: 5, magic: 1, ranged: 1, magic_def: 3, ranged_def: 3, hitpoints: 7 },
      },
    ]);

    const repo = new PrismaMonsterRepository();
    const monsters = await repo.listAll();

    expect(monsters).toHaveLength(1);
    expect(monsters[0]?.stats.hitpoints).toBe(7);
  });

  it("maps bank items and nested item on upsert", async () => {
    mockPrisma.userBankItem.upsert.mockResolvedValue({
      id: 10,
      userId: "user-1",
      itemId: 4151,
      quantity: 2,
      item: {
        id: 4151,
        name: "Abyssal whip",
        slot: "weapon",
        isMembers: true,
        tradeable: true,
        stats: { attack_slash: 82 },
        requirements: { attack: 70 },
      },
    });

    const repo = new PrismaUserBankRepository();
    const bankItem = await repo.upsert({ userId: "user-1", itemId: 4151, quantity: 2 });

    expect(mockPrisma.userBankItem.upsert).toHaveBeenCalledWith({
      where: { userId_itemId: { userId: "user-1", itemId: 4151 } },
      update: { quantity: 2 },
      create: { userId: "user-1", itemId: 4151, quantity: 2 },
      include: { item: true },
    });
    expect(bankItem.item?.name).toBe("Abyssal whip");
  });

  it("deletes bank items with composite key", async () => {
    mockPrisma.userBankItem.delete.mockResolvedValue({});

    const repo = new PrismaUserBankRepository();
    await repo.remove("user-1", 4151);

    expect(mockPrisma.userBankItem.delete).toHaveBeenCalledWith({
      where: { userId_itemId: { userId: "user-1", itemId: 4151 } },
    });
  });

  describe("PrismaItemRepository", () => {
    it("returns null when item not found", async () => {
      mockPrisma.item.findUnique.mockResolvedValue(null);
      const repo = new PrismaItemRepository();
      const item = await repo.getById(99999);
      expect(item).toBeNull();
    });

    it("lists all items", async () => {
      mockPrisma.item.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Item 1",
          slot: "weapon",
          isMembers: false,
          tradeable: true,
          stats: {},
          requirements: null,
        },
        {
          id: 2,
          name: "Item 2",
          slot: "head",
          isMembers: true,
          tradeable: true,
          stats: {},
          requirements: null,
        },
      ]);
      const repo = new PrismaItemRepository();
      const items = await repo.listAll();
      expect(items).toHaveLength(2);
    });

    it("gets items by ids", async () => {
      mockPrisma.item.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Item 1",
          slot: "weapon",
          isMembers: false,
          tradeable: true,
          stats: {},
          requirements: null,
        },
      ]);
      const repo = new PrismaItemRepository();
      const items = await repo.getByIds([1, 2, 3]);
      expect(mockPrisma.item.findMany).toHaveBeenCalledWith({ where: { id: { in: [1, 2, 3] } } });
      expect(items).toHaveLength(1);
    });

    it("returns empty array for empty ids", async () => {
      const repo = new PrismaItemRepository();
      const items = await repo.getByIds([]);
      expect(items).toEqual([]);
      expect(mockPrisma.item.findMany).not.toHaveBeenCalled();
    });

    it("searches items by name", async () => {
      mockPrisma.item.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Abyssal whip",
          slot: "weapon",
          isMembers: true,
          tradeable: true,
          stats: {},
          requirements: null,
        },
      ]);
      const repo = new PrismaItemRepository();
      const items = await repo.searchByName("abyssal");
      expect(mockPrisma.item.findMany).toHaveBeenCalledWith({
        where: { name: { contains: "abyssal", mode: "insensitive" } },
        take: 20,
        orderBy: { name: "asc" },
      });
      expect(items).toHaveLength(1);
    });

    it("gets items by slot", async () => {
      mockPrisma.item.findMany.mockResolvedValue([
        {
          id: 1,
          name: "Dragon helm",
          slot: "head",
          isMembers: true,
          tradeable: true,
          stats: {},
          requirements: null,
        },
      ]);
      const repo = new PrismaItemRepository();
      const items = await repo.getBySlot("head");
      expect(mockPrisma.item.findMany).toHaveBeenCalledWith({
        where: { slot: "head" },
        orderBy: { name: "asc" },
      });
      expect(items).toHaveLength(1);
    });

    it("upserts prices", async () => {
      mockPrisma.item.update.mockResolvedValue({});
      const repo = new PrismaItemRepository();
      const fetchedAt = new Date();
      await repo.upsertPrices({ 1: 1000, 2: 2000 }, fetchedAt);
      expect(mockPrisma.item.update).toHaveBeenCalledTimes(2);
    });
  });

  describe("PrismaMonsterRepository", () => {
    it("returns null when monster not found", async () => {
      mockPrisma.monster.findUnique.mockResolvedValue(null);
      const repo = new PrismaMonsterRepository();
      const monster = await repo.getById(99999);
      expect(monster).toBeNull();
    });

    it("searches monsters by name", async () => {
      mockPrisma.monster.findMany.mockResolvedValue([
        { id: 1, name: "Goblin", combatLvl: 2, stats: { hitpoints: 5 } },
      ]);
      const repo = new PrismaMonsterRepository();
      const monsters = await repo.searchByName("gob");
      expect(mockPrisma.monster.findMany).toHaveBeenCalledWith({
        where: { name: { contains: "gob", mode: "insensitive" } },
        take: 20,
        orderBy: { name: "asc" },
      });
      expect(monsters).toHaveLength(1);
    });
  });

  describe("PrismaUserBankRepository", () => {
    it("lists bank items by user", async () => {
      mockPrisma.userBankItem.findMany.mockResolvedValue([
        {
          id: 1,
          userId: "user-1",
          itemId: 100,
          quantity: 5,
          item: {
            id: 100,
            name: "Test item",
            slot: "weapon",
            isMembers: true,
            tradeable: true,
            stats: {},
            requirements: null,
          },
        },
      ]);
      const repo = new PrismaUserBankRepository();
      const items = await repo.listByUser("user-1");
      expect(items).toHaveLength(1);
      const first = items[0];
      expect(first).toBeDefined();
      expect(first?.item?.name).toBe("Test item");
    });
  });
});
