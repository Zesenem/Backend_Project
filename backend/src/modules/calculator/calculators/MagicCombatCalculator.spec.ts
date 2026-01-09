import { describe, it, expect } from "vitest";
import { MagicCombatCalculator } from "./MagicCombatCalculator";
import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Monster } from "../../monsters/Monster";
import type { EquipmentBonuses, SetMultipliers } from "./types";
import type { Item } from "../../items/Item";

const defaultBonuses: EquipmentBonuses = {
  attack_stab: 0,
  attack_slash: 0,
  attack_crush: 0,
  attack_magic: 50,
  attack_ranged: 0,
  melee_strength: 0,
  ranged_strength: 0,
  magic_damage: 15,
  attack_speed: 4,
};

const defaultSetMultipliers: SetMultipliers = {
  accuracyMultiplier: 1,
  strengthMultiplier: 1,
  magicDamageMultiplier: 1,
};

const goblin: Monster = {
  id: 1,
  name: "Goblin",
  combatLvl: 2,
  stats: { defence: 5, magic: 1, ranged: 1, magic_def: 0, ranged_def: 3, hitpoints: 7 },
};

const highDefMonster: Monster = {
  id: 2,
  name: "Steel dragon",
  combatLvl: 246,
  stats: { defence: 215, magic: 50, ranged: 1, magic_def: 100, ranged_def: 80, hitpoints: 210 },
};

function makeWeapon(name: string, magicBonus = 25, magicDamage = 15, attackSpeed = 4): Item {
  return {
    id: Math.floor(Math.random() * 100000),
    name,
    slot: "weapon",
    isMembers: true,
    tradeable: false,
    stats: { attack_magic: magicBonus, magic_damage: magicDamage, attack_speed: attackSpeed },
  };
}

function makeLoadout(weapon: Item): LoadoutRecommendation[] {
  return [{ slot: "weapon", item: weapon }];
}

function makeInput(magicLevel: number, modifiers = {}): CalculateLoadoutInput {
  return {
    monsterId: 1,
    combatStyle: "MAGIC",
    stats: { attack: 1, strength: 1, defence: 1, ranged: 1, magic: magicLevel, prayer: 1 },
    bank: [],
    modifiers,
  };
}

describe("MagicCombatCalculator", () => {
  const calculator = new MagicCombatCalculator();

  describe("powered staff formulas", () => {
    it("calculates Tumeken's Shadow max hit correctly", () => {
      const weapon = makeWeapon("Tumeken's shadow", 35, 0, 5);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(34);
      expect(result.dps).toBeGreaterThan(0);
    });

    it("Tumeken's Shadow triples magic damage bonus", () => {
      const weapon = makeWeapon("Tumeken's shadow", 35, 15, 5);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 15 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(49);
    });

    it("calculates Sanguinesti staff max hit correctly", () => {
      const weapon = makeWeapon("Sanguinesti staff", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(32);
    });

    it("calculates Trident of the swamp max hit correctly", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(31);
    });

    it("calculates Trident of the seas max hit correctly", () => {
      const weapon = makeWeapon("Trident of the seas", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(75);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(20);
    });

    it("calculates Warped sceptre max hit correctly", () => {
      const weapon = makeWeapon("Warped sceptre", 20, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(27);
    });

    it("calculates Dawnbringer fixed max hit correctly", () => {
      const weapon = makeWeapon("Dawnbringer", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(50);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(35);
    });

    it("calculates Accursed sceptre max hit correctly", () => {
      const weapon = makeWeapon("Accursed sceptre", 20, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(31);
    });

    it("calculates Thammaron's sceptre max hit correctly", () => {
      const weapon = makeWeapon("Thammaron's sceptre", 20, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(31);
    });
  });

  describe("standard spells", () => {
    it("calculates standard spell max hit with magic damage bonus", () => {
      const weapon = makeWeapon("Ancient staff", 15, 0, 5);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 10 },
        defaultSetMultipliers
      );

      expect(result.maxHit).toBe(39);
    });
  });

  describe("hit chance", () => {
    it("calculates higher hit chance against low defence monsters", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        defaultBonuses,
        defaultSetMultipliers
      );

      expect(result.hitChance).toBeGreaterThan(0.9);
    });

    it("calculates lower hit chance against high defence monsters", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const result = calculator.computeMetrics(
        loadout,
        input,
        highDefMonster,
        defaultBonuses,
        defaultSetMultipliers
      );

      expect(result.hitChance).toBeLessThan(0.5);
    });
  });

  describe("modifiers and set bonuses", () => {
    it("applies magic damage multiplier from modifiers", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99, { magicDamageMultiplier: 1.15 });

      const resultWithMod = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      const resultWithoutMod = calculator.computeMetrics(
        loadout,
        makeInput(99),
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(resultWithMod.maxHit).toBeGreaterThan(resultWithoutMod.maxHit);
    });

    it("applies set bonus magic damage multiplier", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99);

      const resultWithBonus = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        { ...defaultSetMultipliers, magicDamageMultiplier: 1.025 }
      );

      const resultWithoutBonus = calculator.computeMetrics(
        loadout,
        input,
        goblin,
        { ...defaultBonuses, magic_damage: 0 },
        defaultSetMultipliers
      );

      expect(resultWithBonus.maxHit).toBeGreaterThanOrEqual(resultWithoutBonus.maxHit);
    });

    it("applies accuracy multiplier from modifiers", () => {
      const weapon = makeWeapon("Trident of the swamp", 25, 0, 4);
      const loadout = makeLoadout(weapon);
      const input = makeInput(99, { accuracyMultiplier: 1.15 });

      const resultWithMod = calculator.computeMetrics(
        loadout,
        input,
        highDefMonster,
        defaultBonuses,
        defaultSetMultipliers
      );

      const resultWithoutMod = calculator.computeMetrics(
        loadout,
        makeInput(99),
        highDefMonster,
        defaultBonuses,
        defaultSetMultipliers
      );

      expect(resultWithMod.hitChance).toBeGreaterThan(resultWithoutMod.hitChance);
    });
  });

  describe("DPS calculation", () => {
    it("calculates higher DPS with faster attack speed", () => {
      const fastWeapon = makeWeapon("Fast staff", 25, 0, 3);
      const slowWeapon = makeWeapon("Slow staff", 25, 0, 5);

      const input = makeInput(99);

      const fastResult = calculator.computeMetrics(
        makeLoadout(fastWeapon),
        input,
        goblin,
        defaultBonuses,
        defaultSetMultipliers
      );

      const slowResult = calculator.computeMetrics(
        makeLoadout(slowWeapon),
        input,
        goblin,
        defaultBonuses,
        defaultSetMultipliers
      );

      expect(fastResult.dps).toBeGreaterThan(slowResult.dps);
    });
  });
});
