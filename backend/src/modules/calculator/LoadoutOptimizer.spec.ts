import { describe, it, expect } from "vitest";
import { LoadoutOptimizer } from "./LoadoutOptimizer";
import type { CalculateLoadoutInput } from "./dto/CalculateLoadoutInput";
import type { Item } from "../items/Item";
import type { Monster } from "../monsters/Monster";

const items: Item[] = [
  {
    id: 4151,
    name: "Abyssal whip",
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_slash: 82, melee_strength: 82 },
    requirements: { attack: 70 },
  },
  {
    id: 4587,
    name: "Dragon scimitar",
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_slash: 67, melee_strength: 66 },
    requirements: { attack: 60 },
  },
  {
    id: 7462,
    name: "Barrows gloves",
    slot: "hands",
    isMembers: true,
    tradeable: false,
    stats: { attack_slash: 12, melee_strength: 12 },
    requirements: { defence: 70 },
  },
  {
    id: 9999,
    name: "Best in slot sword",
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_slash: 120, melee_strength: 120 },
    requirements: { attack: 75 },
  },
  {
    id: 20000,
    name: "Rune crossbow",
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_ranged: 90, ranged_strength: 0, attack_speed: 5 },
    requirements: { ranged: 61 },
  },
  {
    id: 20001,
    name: "Magic shortbow (i)",
    slot: "weapon",
    isMembers: true,
    tradeable: false,
    stats: { attack_ranged: 75, ranged_strength: 55, attack_speed: 4 },
    requirements: { ranged: 50 },
  },
  {
    id: 20002,
    name: "Trident of the seas",
    slot: "weapon",
    isMembers: true,
    tradeable: false,
    stats: { attack_magic: 25, magic_damage: 25, attack_speed: 4 },
    requirements: { magic: 75 },
  },
  {
    id: 20003,
    name: "Void knight top",
    slot: "body",
    isMembers: true,
    tradeable: false,
    stats: {},
  },
  {
    id: 20004,
    name: "Void knight robe",
    slot: "legs",
    isMembers: true,
    tradeable: false,
    stats: {},
  },
  {
    id: 20005,
    name: "Void knight gloves",
    slot: "hands",
    isMembers: true,
    tradeable: false,
    stats: {},
  },
  {
    id: 20006,
    name: "Void melee helm",
    slot: "head",
    isMembers: true,
    tradeable: false,
    stats: {},
  },
  {
    id: 11802,
    name: "Armadyl godsword",
    slot: "weapon",
    isMembers: true,
    tradeable: true,
    stats: { attack_slash: 132, melee_strength: 132, attack_speed: 6, two_handed: true },
    requirements: { attack: 75 },
  },
  {
    id: 8850,
    name: "Rune defender",
    slot: "shield",
    isMembers: true,
    tradeable: false,
    stats: { attack_stab: 20, attack_slash: 19, attack_crush: 18, melee_strength: 5 },
    requirements: { attack: 40, defence: 40 },
  },
  {
    id: 30000,
    name: "Rune arrow",
    slot: "ammo",
    isMembers: true,
    tradeable: true,
    stats: { ranged_strength: 49 },
  },
  {
    id: 30001,
    name: "Runite bolt",
    slot: "ammo",
    isMembers: true,
    tradeable: true,
    stats: { ranged_strength: 30 },
  },
];

const monster: Monster = {
  id: 1,
  name: "Goblin",
  combatLvl: 2,
  stats: { defence: 5, magic: 1, ranged: 1, magic_def: 3, ranged_def: 3, hitpoints: 7 },
};

describe("LoadoutOptimizer", () => {
  it("selects best weapon by combat style and requirements", () => {
    const optimizer = new LoadoutOptimizer();
    const input: CalculateLoadoutInput = {
      monsterId: 1,
      combatStyle: "SLASH",
      stats: { attack: 75, strength: 80, defence: 70, ranged: 1, magic: 1, prayer: 1 },
      bank: [
        { itemId: 4151, quantity: 1 },
        { itemId: 4587, quantity: 1 },
      ],
    };

    const result = optimizer.optimize({ input, items, monster });

    const weapon = result.loadout.find((l) => l.slot === "weapon");
    expect(weapon?.item.id).toBe(4151);
    expect(result.metrics.dps).toBeGreaterThan(0);
  });

  it("skips items that do not meet requirements", () => {
    const optimizer = new LoadoutOptimizer();
    const input: CalculateLoadoutInput = {
      monsterId: 1,
      combatStyle: "SLASH",
      stats: { attack: 80, strength: 80, defence: 65, ranged: 1, magic: 1, prayer: 1 },
      bank: [
        { itemId: 4587, quantity: 1 },
        { itemId: 7462, quantity: 1 },
      ],
    };

    const result = optimizer.optimize({ input, items, monster });

    const weapon = result.loadout.find((l) => l.slot === "weapon");
    expect(weapon?.item.id).toBe(4587);
    const gloves = result.loadout.find((l) => l.slot === "hands");
    expect(gloves).toBeUndefined();
    const weaponUpgrade = result.upgrades.find((u) => u.slot === "weapon");
    expect(weaponUpgrade).toBeDefined();
    expect(weaponUpgrade?.upgradeItem.id).not.toBe(weapon?.item.id);
    expect(weaponUpgrade?.gain).toBeGreaterThan(0);
  });

  it("applies ranged rapid speed and void bonuses", () => {
    const optimizer = new LoadoutOptimizer();
    const input: CalculateLoadoutInput = {
      monsterId: 1,
      combatStyle: "RANGED",
      attackStyle: "RAPID",
      stats: { attack: 1, strength: 1, defence: 1, ranged: 75, magic: 1, prayer: 1 },
      bank: [
        { itemId: 20000, quantity: 1 },
        { itemId: 20001, quantity: 1 },
        { itemId: 30000, quantity: 200 },
        { itemId: 30001, quantity: 200 },
        { itemId: 20003, quantity: 1 },
        { itemId: 20004, quantity: 1 },
        { itemId: 20005, quantity: 1 },
        { itemId: 20006, quantity: 1 },
      ],
      context: {},
    };

    const result = optimizer.optimize({ input, items, monster });
    const weapon = result.loadout.find((l) => l.slot === "weapon");
    expect(weapon?.item.id).toBe(20001);
    expect(result.metrics.dps).toBeGreaterThan(0);
  });

  it("applies magic damage multipliers", () => {
    const optimizer = new LoadoutOptimizer();
    const input: CalculateLoadoutInput = {
      monsterId: 1,
      combatStyle: "MAGIC",
      stats: { attack: 1, strength: 1, defence: 1, ranged: 1, magic: 90, prayer: 1 },
      bank: [{ itemId: 20002, quantity: 1 }],
      modifiers: { magicDamageMultiplier: 1.1 },
      context: { targetIsUndead: true },
    };

    const result = optimizer.optimize({ input, items, monster });
    expect(result.metrics.maxHit).toBeGreaterThan(0);
    expect(result.metrics.dps).toBeGreaterThan(0);
  });

  it("drops shield when two-handed weapon is best", () => {
    const optimizer = new LoadoutOptimizer();
    const input: CalculateLoadoutInput = {
      monsterId: 1,
      combatStyle: "SLASH",
      stats: { attack: 80, strength: 90, defence: 80, ranged: 1, magic: 1, prayer: 1 },
      bank: [
        { itemId: 11802, quantity: 1 },
        { itemId: 8850, quantity: 1 },
      ],
    };

    const result = optimizer.optimize({ input, items, monster });
    const shield = result.loadout.find((l) => l.slot === "shield");
    expect(shield).toBeUndefined();
  });
});
