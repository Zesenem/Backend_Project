import { describe, it, expect, vi, beforeEach, beforeAll } from "vitest";
import { app } from "@/app";
import type { Item } from "@/modules/items/Item";
import type { Monster } from "@/modules/monsters/Monster";

const mockItems: Item[] = [
  {
    id: 1,
    name: "Bronze sword",
    slot: "weapon",
    isMembers: false,
    tradeable: true,
    stats: { attack_slash: 5, melee_strength: 5 },
    requirements: { attack: 1 },
  },
  {
    id: 2,
    name: "Iron sword",
    slot: "weapon",
    isMembers: false,
    tradeable: true,
    stats: { attack_slash: 10, melee_strength: 10 },
    requirements: { attack: 10 },
  },
];

const mockMonster: Monster = {
  id: 1,
  name: "Goblin",
  combatLvl: 2,
  stats: { defence: 5, magic_def: 3, ranged_def: 3, magic: 1, ranged: 1, hitpoints: 7 },
};

const itemRepo = vi.hoisted(() => ({
  getByIds: vi.fn(async () => mockItems),
  getById: vi.fn(),
  listAll: vi.fn(),
  searchByName: vi.fn(),
  getBySlot: vi.fn(),
}));

const monsterRepo = vi.hoisted(() => ({
  getById: vi.fn(async () => mockMonster),
  listAll: vi.fn(),
  searchByName: vi.fn(),
}));

const bankRepo = vi.hoisted(() => ({
  listByUser: vi.fn(async () => [
    { userId: "user-1", itemId: 1, quantity: 1 },
    { userId: "user-1", itemId: 2, quantity: 1 },
  ]),
  upsert: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/infra/repositories/prisma/PrismaItemRepository", () => ({
  PrismaItemRepository: class {
    getByIds = itemRepo.getByIds;
    getById = itemRepo.getById;
    listAll = itemRepo.listAll;
    searchByName = itemRepo.searchByName;
    getBySlot = itemRepo.getBySlot;
  },
}));

vi.mock("@/infra/repositories/prisma/PrismaMonsterRepository", () => ({
  PrismaMonsterRepository: class {
    getById = monsterRepo.getById;
    listAll = monsterRepo.listAll;
    searchByName = monsterRepo.searchByName;
  },
}));

vi.mock("@/infra/repositories/prisma/PrismaUserBankRepository", () => ({
  PrismaUserBankRepository: class {
    listByUser = bankRepo.listByUser;
    upsert = bankRepo.upsert;
    remove = bankRepo.remove;
  },
}));

vi.mock("@/infra/external/OsrsWikiPriceService", () => ({
  OsrsWikiPriceService: class {
    async getPrices() {
      return {};
    }
  },
}));

describe("Calculator loadout route", () => {
  beforeAll(async () => {
    await app.ready();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
    itemRepo.listAll.mockResolvedValue(mockItems);
  });

  it("returns optimized loadout for user bank", async () => {
    const token = app.jwt.sign({ sub: "user-1", email: "user@example.com" }, { expiresIn: "15m" });

    const response = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      headers: {
        authorization: `Bearer ${token}`,
      },
      payload: {
        userId: "user-1",
        monsterId: 1,
        combatStyle: "SLASH",
        stats: {
          attack: 20,
          strength: 20,
          defence: 20,
          ranged: 1,
          magic: 1,
          prayer: 1,
        },
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { result: { loadout: { item: Item }[]; upgrades: any[] } };
    expect(body.result.loadout.length).toBeGreaterThan(0);
    expect(body.result.loadout?.[0]?.item.name).toBe("Iron sword");
    expect(body.result.upgrades.length).toBeGreaterThanOrEqual(0);
  });

  it("rejects userId requests without auth", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        userId: "user-1",
        monsterId: 1,
        combatStyle: "SLASH",
        stats: {
          attack: 20,
          strength: 20,
          defence: 20,
          ranged: 1,
          magic: 1,
          prayer: 1,
        },
      },
    });

    expect(response.statusCode).toBe(401);
  });

  it("rejects userId requests when token user mismatches", async () => {
    const token = app.jwt.sign({ sub: "user-2", email: "user2@example.com" }, { expiresIn: "15m" });

    const response = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      headers: {
        authorization: `Bearer ${token}`,
      },
      payload: {
        userId: "user-1",
        monsterId: 1,
        combatStyle: "SLASH",
        stats: {
          attack: 20,
          strength: 20,
          defence: 20,
          ranged: 1,
          magic: 1,
          prayer: 1,
        },
      },
    });

    expect(response.statusCode).toBe(403);
  });

  it("allows anonymous calculation with inline bank", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: {
          attack: 20,
          strength: 20,
          defence: 20,
          ranged: 1,
          magic: 1,
          prayer: 1,
        },
        bank: [
          { itemId: 1, quantity: 1 },
          { itemId: 2, quantity: 1 },
        ],
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { result: { loadout: { item: Item }[] } };
    expect(body.result.loadout?.[0]?.item.name).toBe("Iron sword");
  });
});
