import { describe, it, expect } from "vitest";
import { computeSetMultipliers } from "./setBonuses";
import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Item } from "../../items/Item";

function makeItem(name: string, slot: string): Item {
  return {
    id: Math.floor(Math.random() * 100000),
    name,
    slot,
    isMembers: true,
    tradeable: false,
    stats: {},
  };
}

function makeLoadout(items: { name: string; slot: string }[]): LoadoutRecommendation[] {
  return items.map((i) => ({ slot: i.slot, item: makeItem(i.name, i.slot) }));
}

function makeInput(
  combatStyle: CalculateLoadoutInput["combatStyle"],
  context: CalculateLoadoutInput["context"] = {}
): CalculateLoadoutInput {
  return {
    monsterId: 1,
    combatStyle,
    stats: { attack: 99, strength: 99, defence: 99, ranged: 99, magic: 99, prayer: 99 },
    bank: [],
    context,
  };
}

describe("setBonuses", () => {
  describe("Void Knight set bonus", () => {
    const voidCore = [
      { name: "Void knight top", slot: "body" },
      { name: "Void knight robe", slot: "legs" },
      { name: "Void knight gloves", slot: "hands" },
    ];

    const eliteVoidCore = [
      { name: "Elite void top", slot: "body" },
      { name: "Elite void robe", slot: "legs" },
      { name: "Void knight gloves", slot: "hands" },
    ];

    it("applies melee void bonus with void melee helm", () => {
      const loadout = makeLoadout([...voidCore, { name: "Void melee helm", slot: "head" }]);
      const input = makeInput("SLASH");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.1);
      expect(result.strengthMultiplier).toBe(1.1);
    });

    it("applies void bonus for all melee styles", () => {
      const loadout = makeLoadout([...voidCore, { name: "Void melee helm", slot: "head" }]);

      expect(computeSetMultipliers(loadout, makeInput("STAB")).accuracyMultiplier).toBe(1.1);
      expect(computeSetMultipliers(loadout, makeInput("SLASH")).accuracyMultiplier).toBe(1.1);
      expect(computeSetMultipliers(loadout, makeInput("CRUSH")).accuracyMultiplier).toBe(1.1);
    });

    it("applies ranged void bonus with ranger helm", () => {
      const loadout = makeLoadout([...voidCore, { name: "Void ranger helm", slot: "head" }]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.1);
      expect(result.strengthMultiplier).toBe(1.1);
    });

    it("applies elite void ranged bonus (12.5% damage)", () => {
      const loadout = makeLoadout([...eliteVoidCore, { name: "Void ranger helm", slot: "head" }]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.1);
      expect(result.strengthMultiplier).toBe(1.125);
    });

    it("applies magic void bonus with mage helm", () => {
      const loadout = makeLoadout([...voidCore, { name: "Void mage helm", slot: "head" }]);
      const input = makeInput("MAGIC");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.45);
      expect(result.magicDamageMultiplier).toBe(1);
    });

    it("applies elite void magic damage bonus (2.5%)", () => {
      const loadout = makeLoadout([...eliteVoidCore, { name: "Void mage helm", slot: "head" }]);
      const input = makeInput("MAGIC");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.45);
      expect(result.magicDamageMultiplier).toBe(1.025);
    });

    it("does not apply bonus without complete set", () => {
      const loadout = makeLoadout([
        { name: "Void knight top", slot: "body" },
        { name: "Void melee helm", slot: "head" },
      ]);
      const input = makeInput("SLASH");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });

    it("does not apply bonus with wrong helm type", () => {
      const loadout = makeLoadout([
        ...voidCore,
        { name: "Void ranger helm", slot: "head" }, 
      ]);
      const input = makeInput("SLASH");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });
  });

  describe("Crystal armour set bonus", () => {
    it("applies crystal bonus with Bow of faerdhinen and full crystal armour", () => {
      const loadout = makeLoadout([
        { name: "Bow of faerdhinen", slot: "weapon" },
        { name: "Crystal helm", slot: "head" },
        { name: "Crystal body", slot: "body" },
        { name: "Crystal legs", slot: "legs" },
      ]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBeCloseTo(1.18, 2);
      expect(result.strengthMultiplier).toBeCloseTo(1.09, 2);
    });

    it("applies crystal bonus with crystal bow", () => {
      const loadout = makeLoadout([
        { name: "Crystal bow", slot: "weapon" },
        { name: "Crystal helm", slot: "head" },
        { name: "Crystal body", slot: "body" },
      ]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBeCloseTo(1.12, 2);
      expect(result.strengthMultiplier).toBeCloseTo(1.06, 2);
    });

    it("applies partial crystal bonus with fewer pieces", () => {
      const loadout = makeLoadout([
        { name: "Bow of faerdhinen", slot: "weapon" },
        { name: "Crystal helm", slot: "head" },
      ]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBeCloseTo(1.06, 2);
      expect(result.strengthMultiplier).toBeCloseTo(1.03, 2);
    });

    it("does not apply crystal bonus without crystal bow/bofa", () => {
      const loadout = makeLoadout([
        { name: "Magic shortbow", slot: "weapon" },
        { name: "Crystal helm", slot: "head" },
        { name: "Crystal body", slot: "body" },
        { name: "Crystal legs", slot: "legs" },
      ]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });

    it("does not apply crystal bonus for non-ranged styles", () => {
      const loadout = makeLoadout([
        { name: "Bow of faerdhinen", slot: "weapon" },
        { name: "Crystal helm", slot: "head" },
        { name: "Crystal body", slot: "body" },
        { name: "Crystal legs", slot: "legs" },
      ]);
      const input = makeInput("MAGIC");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });

    it("does not apply crystal bonus without any crystal armour", () => {
      const loadout = makeLoadout([
        { name: "Bow of faerdhinen", slot: "weapon" },
        { name: "Armadyl helmet", slot: "head" },
      ]);
      const input = makeInput("RANGED");

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });
  });

  describe("Slayer helm / Black mask bonus", () => {
    it("applies slayer helm bonus when on task", () => {
      const loadout = makeLoadout([{ name: "Slayer helmet (i)", slot: "head" }]);
      const input = makeInput("SLASH", { onSlayerTask: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.15);
      expect(result.strengthMultiplier).toBe(1.15);
    });

    it("applies black mask bonus when on task", () => {
      const loadout = makeLoadout([{ name: "Black mask (i)", slot: "head" }]);
      const input = makeInput("SLASH", { onSlayerTask: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.15);
      expect(result.strengthMultiplier).toBe(1.15);
    });

    it("does not apply slayer bonus when not on task", () => {
      const loadout = makeLoadout([{ name: "Slayer helmet (i)", slot: "head" }]);
      const input = makeInput("SLASH", { onSlayerTask: false });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });

    it("does not apply slayer bonus without helm", () => {
      const loadout = makeLoadout([{ name: "Neitiznot faceguard", slot: "head" }]);
      const input = makeInput("SLASH", { onSlayerTask: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });
  });

  describe("Salve amulet bonus", () => {
    it("applies salve bonus against undead", () => {
      const loadout = makeLoadout([{ name: "Salve amulet (ei)", slot: "neck" }]);
      const input = makeInput("SLASH", { targetIsUndead: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.2);
      expect(result.strengthMultiplier).toBe(1.2);
    });

    it("does not apply salve bonus against non-undead", () => {
      const loadout = makeLoadout([{ name: "Salve amulet (ei)", slot: "neck" }]);
      const input = makeInput("SLASH", { targetIsUndead: false });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });

    it("does not apply salve bonus without amulet", () => {
      const loadout = makeLoadout([{ name: "Amulet of torture", slot: "neck" }]);
      const input = makeInput("SLASH", { targetIsUndead: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1);
      expect(result.strengthMultiplier).toBe(1);
    });
  });

  describe("stacking bonuses", () => {
    it("stacks void and slayer bonuses", () => {
      const loadout = makeLoadout([
        { name: "Void knight top", slot: "body" },
        { name: "Void knight robe", slot: "legs" },
        { name: "Void knight gloves", slot: "hands" },
        { name: "Void melee helm", slot: "head" }, 
      ]);
      const input = makeInput("SLASH", { onSlayerTask: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBe(1.1);
    });

    it("stacks crystal and slayer bonuses", () => {
      const loadout = makeLoadout([
        { name: "Bow of faerdhinen", slot: "weapon" },
        { name: "Slayer helmet (i)", slot: "head" }, 
        { name: "Crystal body", slot: "body" },
        { name: "Crystal legs", slot: "legs" },
      ]);
      const input = makeInput("RANGED", { onSlayerTask: true });

      const result = computeSetMultipliers(loadout, input);

      expect(result.accuracyMultiplier).toBeCloseTo(1.288, 2);
      expect(result.strengthMultiplier).toBeCloseTo(1.219, 2);
    });
  });
});
