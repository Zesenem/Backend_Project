import { describe, it, expect } from "vitest";
import type { Item } from "../../items/Item";
import type { CombatStyle } from "../dto/CalculateLoadoutInput";
import {
  EQUIPMENT_SLOTS,
  scoreItem,
  getAttackSpeed,
  groupBySlot,
  meetsRequirements,
  pickBestForSlot,
  normalizeUpgradeName,
} from "./itemScoring";

const makeItem = (overrides: Partial<Item>): Item => ({
  id: 1,
  name: "Test item",
  slot: "weapon",
  isMembers: false,
  tradeable: true,
  stats: {},
  ...overrides,
});

describe("itemScoring", () => {
  describe("EQUIPMENT_SLOTS", () => {
    it("includes all equipment slots", () => {
      expect(EQUIPMENT_SLOTS).toContain("head");
      expect(EQUIPMENT_SLOTS).toContain("cape");
      expect(EQUIPMENT_SLOTS).toContain("neck");
      expect(EQUIPMENT_SLOTS).toContain("body");
      expect(EQUIPMENT_SLOTS).toContain("legs");
      expect(EQUIPMENT_SLOTS).toContain("feet");
      expect(EQUIPMENT_SLOTS).toContain("hands");
      expect(EQUIPMENT_SLOTS).toContain("ring");
      expect(EQUIPMENT_SLOTS).toContain("weapon");
      expect(EQUIPMENT_SLOTS).toContain("shield");
      expect(EQUIPMENT_SLOTS).toContain("ammo");
    });
  });

  describe("scoreItem", () => {
    it("scores STAB style with attack_stab and melee_strength", () => {
      const item = makeItem({
        stats: { attack_stab: 50, attack_slash: 10, melee_strength: 30 },
      });
      expect(scoreItem(item, "STAB")).toBe(80);
    });

    it("scores SLASH style with attack_slash and melee_strength", () => {
      const item = makeItem({
        stats: { attack_stab: 10, attack_slash: 60, melee_strength: 40 },
      });
      expect(scoreItem(item, "SLASH")).toBe(100);
    });

    it("scores CRUSH style with attack_crush and melee_strength", () => {
      const item = makeItem({
        stats: { attack_crush: 70, melee_strength: 35 },
      });
      expect(scoreItem(item, "CRUSH")).toBe(105);
    });

    it("scores RANGED style with attack_ranged and ranged_strength", () => {
      const item = makeItem({
        stats: { attack_ranged: 100, ranged_strength: 80 },
      });
      expect(scoreItem(item, "RANGED")).toBe(180);
    });

    it("scores MAGIC style with attack_magic and magic_damage", () => {
      const item = makeItem({
        stats: { attack_magic: 25, magic_damage: 5 },
      });
      expect(scoreItem(item, "MAGIC")).toBe(30);
    });

    it("returns 0 for unknown style", () => {
      const item = makeItem({ stats: { attack_stab: 50, melee_strength: 30 } });
      expect(scoreItem(item, "UNKNOWN" as CombatStyle)).toBe(0);
    });

    it("handles missing stats gracefully", () => {
      const item = makeItem({});
      expect(scoreItem(item, "STAB")).toBe(0);
      expect(scoreItem(item, "RANGED")).toBe(0);
    });
  });

  describe("getAttackSpeed", () => {
    it("returns item attack_speed as base", () => {
      const item = makeItem({ stats: { attack_speed: 5 } });
      expect(getAttackSpeed(item, "SLASH")).toBe(5);
    });

    it("defaults to 4 if attack_speed is missing", () => {
      const item = makeItem({});
      expect(getAttackSpeed(item, "SLASH")).toBe(4);
    });

    it("subtracts 1 for RAPID ranged attack style", () => {
      const item = makeItem({ stats: { attack_speed: 5 } });
      expect(getAttackSpeed(item, "RANGED", "RAPID")).toBe(4);
    });

    it("does not modify speed for ACCURATE ranged", () => {
      const item = makeItem({ stats: { attack_speed: 5 } });
      expect(getAttackSpeed(item, "RANGED", "ACCURATE")).toBe(5);
    });

    it("does not modify speed for melee even with RAPID", () => {
      const item = makeItem({ stats: { attack_speed: 5 } });
      expect(getAttackSpeed(item, "SLASH", "RAPID")).toBe(5);
    });

    it("never returns less than 1", () => {
      const item = makeItem({ stats: { attack_speed: 1 } });
      expect(getAttackSpeed(item, "RANGED", "RAPID")).toBe(1);
    });
  });

  describe("groupBySlot", () => {
    it("groups items by their slot", () => {
      const items = [
        makeItem({ id: 1, slot: "weapon" }),
        makeItem({ id: 2, slot: "weapon" }),
        makeItem({ id: 3, slot: "head" }),
        makeItem({ id: 4, slot: "body" }),
      ];
      const grouped = groupBySlot(items);
      expect(grouped["weapon"]).toHaveLength(2);
      expect(grouped["head"]).toHaveLength(1);
      expect(grouped["body"]).toHaveLength(1);
    });

    it("returns empty object for empty array", () => {
      expect(groupBySlot([])).toEqual({});
    });
  });

  describe("meetsRequirements", () => {
    const stats = {
      attack: 70,
      strength: 70,
      defence: 70,
      ranged: 70,
      magic: 70,
      prayer: 43,
    };

    it("returns true when no requirements", () => {
      const item = makeItem({});
      expect(meetsRequirements(stats, item)).toBe(true);
    });

    it("returns true when all requirements met", () => {
      const item = makeItem({
        requirements: { attack: 70, strength: 70 },
      });
      expect(meetsRequirements(stats, item)).toBe(true);
    });

    it("returns false when attack requirement not met", () => {
      const item = makeItem({
        requirements: { attack: 75 },
      });
      expect(meetsRequirements(stats, item)).toBe(false);
    });

    it("returns false when any requirement not met", () => {
      const item = makeItem({
        requirements: { attack: 70, magic: 99 },
      });
      expect(meetsRequirements(stats, item)).toBe(false);
    });
  });

  describe("pickBestForSlot", () => {
    it("returns null for empty array", () => {
      expect(pickBestForSlot([], "SLASH")).toBe(null);
    });

    it("picks the item with highest score for the style", () => {
      const items = [
        makeItem({ id: 1, stats: { attack_slash: 50, melee_strength: 50 } }),
        makeItem({ id: 2, stats: { attack_slash: 80, melee_strength: 60 } }),
        makeItem({ id: 3, stats: { attack_slash: 30, melee_strength: 30 } }),
      ];
      const best = pickBestForSlot(items, "SLASH");
      expect(best?.id).toBe(2);
    });

    it("works for ranged style", () => {
      const items = [
        makeItem({ id: 1, stats: { attack_ranged: 80, ranged_strength: 100 } }),
        makeItem({ id: 2, stats: { attack_ranged: 100, ranged_strength: 80 } }),
      ];
      const best = pickBestForSlot(items, "RANGED");
      expect(best?.id).toBe(1);
    });
  });

  describe("normalizeUpgradeName", () => {
    it("removes imbued suffix (i)", () => {
      expect(normalizeUpgradeName("Berserker ring (i)")).toBe("berserker ring");
      expect(normalizeUpgradeName("Archers ring (i)")).toBe("archers ring");
    });

    it("removes ornament kit suffix (or)", () => {
      expect(normalizeUpgradeName("Torture ornament (or)")).toBe("torture ornament");
    });

    it("removes gilded suffix (g)", () => {
      expect(normalizeUpgradeName("Rune platebody (g)")).toBe("rune platebody");
    });

    it("removes trimmed suffix (t)", () => {
      expect(normalizeUpgradeName("Rune platebody (t)")).toBe("rune platebody");
    });

    it("removes poison suffixes (p), (p+), (p++)", () => {
      expect(normalizeUpgradeName("Dragon dagger (p)")).toBe("dragon dagger");
      expect(normalizeUpgradeName("Dragon dagger (p+)")).toBe("dragon dagger");
      expect(normalizeUpgradeName("Dragon dagger (p++)")).toBe("dragon dagger");
    });

    it("removes trailing numbers", () => {
      expect(normalizeUpgradeName("Super combat potion 4")).toBe("super combat potion");
      expect(normalizeUpgradeName("Prayer potion 3")).toBe("prayer potion");
    });

    it("normalizes to lowercase", () => {
      expect(normalizeUpgradeName("Abyssal Whip")).toBe("abyssal whip");
    });

    it("removes leading/trailing spaces", () => {
      expect(normalizeUpgradeName("  Dragon scimitar  ")).toBe("dragon scimitar");
    });

    it("handles names without special suffixes", () => {
      expect(normalizeUpgradeName("Abyssal whip")).toBe("abyssal whip");
    });
  });
});
