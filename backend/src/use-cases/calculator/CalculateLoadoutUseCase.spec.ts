import { describe, it, expect } from "vitest";
import { CalculateLoadoutUseCase } from "./CalculateLoadoutUseCase";
import { LoadoutOptimizer } from "@/modules/calculator/LoadoutOptimizer";
import type { Item } from "@/modules/items/Item";
import type { Monster } from "@/modules/monsters/Monster";
import type { ItemRepository } from "@/modules/items/ItemRepository";
import type { MonsterRepository } from "@/modules/monsters/MonsterRepository";
import type { PriceService } from "@/modules/pricing/PriceService";

class FakeItemRepo implements ItemRepository {
  constructor(private items: Item[]) {}
  async getById(itemId: number) {
    return this.items.find((item) => item.id === itemId) ?? null;
  }
  async getByIds(itemIds: number[]) {
    return this.items.filter((item) => itemIds.includes(item.id));
  }
  async listAll() {
    return this.items;
  }
  async searchByName(name: string, limit = 20) {
    return this.items
      .filter((item) => item.name.toLowerCase().includes(name.toLowerCase()))
      .slice(0, limit);
  }
  async getBySlot(slot: string) {
    return this.items.filter((item) => item.slot === slot);
  }
}

class FakeMonsterRepo implements MonsterRepository {
  constructor(private monster: Monster) {}
  async getById(id: number) {
    if (id === this.monster.id) return this.monster;
    return null;
  }
  async listAll() {
    return [this.monster];
  }
  async searchByName(name: string, limit = 20) {
    const matches = this.monster.name.toLowerCase().includes(name.toLowerCase())
      ? [this.monster]
      : [];
    return matches.slice(0, limit);
  }
}

class FakePriceService implements PriceService {
  async getPrices(ids: number[]): Promise<Record<number, number>> {
    const map: Record<number, number> = {};
    ids.forEach((id) => (map[id] = 100_000));
    return map;
  }
}

describe("CalculateLoadoutUseCase", () => {
  it("calculates a loadout given bank, items, and monster", async () => {
    const items: Item[] = [
      {
        id: 1,
        name: "Bronze sword",
        slot: "weapon",
        stats: { attack_slash: 5, melee_strength: 2, two_handed: false },
        requirements: null,
        isMembers: false,
        tradeable: true,
      },
      {
        id: 2,
        name: "Iron helm",
        slot: "head",
        stats: { defence_stab: 3, defence_slash: 3, defence_crush: 3, two_handed: false },
        requirements: null,
        isMembers: false,
        tradeable: true,
      },
    ];
    const monster: Monster = {
      id: 1,
      name: "Dummy",
      combatLvl: 1,
      stats: { hitpoints: 10, defence: 1, magic_def: 1, ranged_def: 1, magic: 1, ranged: 1 },
    };

    const sut = new CalculateLoadoutUseCase(
      new FakeItemRepo(items),
      new FakeMonsterRepo(monster),
      new LoadoutOptimizer(),
      new FakePriceService(),
      new Map(),
    );

    const result = await sut.execute({
      input: {
        monsterId: 1,
        combatStyle: "SLASH",
        attackStyle: "ACCURATE",
        stats: { attack: 10, strength: 10, defence: 10, ranged: 1, magic: 1, prayer: 1 },
        bank: [
          { itemId: 1, quantity: 1 },
          { itemId: 2, quantity: 1 },
        ],
      },
    });

    expect(result.loadout.length).toBeGreaterThan(0);
  });

  it("throws when monster is missing", async () => {
    const sut = new CalculateLoadoutUseCase(
      new FakeItemRepo([]),
      new FakeMonsterRepo({
        id: 99,
        name: "None",
        combatLvl: 0,
        stats: { hitpoints: 0, defence: 0, magic_def: 0, ranged_def: 0, magic: 0, ranged: 0 },
      }),
      new LoadoutOptimizer(),
      new FakePriceService(),
      new Map(),
    );

    await expect(
      sut.execute({
        input: {
          monsterId: 1,
          combatStyle: "SLASH",
          attackStyle: "ACCURATE",
          stats: { attack: 10, strength: 10, defence: 10, ranged: 1, magic: 1, prayer: 1 },
          bank: [],
        },
      }),
    ).rejects.toThrow("Monster not found");
  });
});
