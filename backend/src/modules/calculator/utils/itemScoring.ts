import type { Item } from "../../items/Item";
import type { CombatStyle } from "../dto/CalculateLoadoutInput";
export const EQUIPMENT_SLOTS = [
  "head",
  "cape",
  "neck",
  "ammo",
  "weapon",
  "shield",
  "body",
  "legs",
  "hands",
  "feet",
  "ring",
] as const;
export function scoreItem(item: Item, style: CombatStyle): number {
  const s = item.stats || {};
  switch (style) {
    case "STAB":
      return (s.attack_stab ?? 0) + (s.melee_strength ?? 0);
    case "SLASH":
      return (s.attack_slash ?? 0) + (s.melee_strength ?? 0);
    case "CRUSH":
      return (s.attack_crush ?? 0) + (s.melee_strength ?? 0);
    case "RANGED":
      return (s.attack_ranged ?? 0) + (s.ranged_strength ?? 0);
    case "MAGIC":
      return (s.attack_magic ?? 0) + (s.magic_damage ?? 0);
    default:
      return 0;
  }
}

export function getAttackSpeed(item: Item, style: CombatStyle, attackStyle?: string): number {
  const base = item.stats?.attack_speed ?? 4;
  const isRapid = style === "RANGED" && attackStyle === "RAPID";
  return Math.max(1, base - (isRapid ? 1 : 0));
}
export function groupBySlot(items: Item[]): Record<string, Item[]> {
  return items.reduce<Record<string, Item[]>>((acc, item) => {
    const slot = item.slot;
    const bucket = acc[slot] ?? (acc[slot] = []);
    bucket.push(item);
    return acc;
  }, {});
}
export function meetsRequirements(
  playerStats: {
    attack: number;
    strength: number;
    defence: number;
    ranged: number;
    magic: number;
    prayer: number;
  },
  item: Item
): boolean {
  const req = item.requirements;
  if (!req) return true;
  return (
    (req.attack ?? -Infinity) <= playerStats.attack &&
    (req.strength ?? -Infinity) <= playerStats.strength &&
    (req.defence ?? -Infinity) <= playerStats.defence &&
    (req.ranged ?? -Infinity) <= playerStats.ranged &&
    (req.magic ?? -Infinity) <= playerStats.magic &&
    (req.prayer ?? -Infinity) <= playerStats.prayer
  );
}
export function pickBestForSlot(items: Item[], style: CombatStyle): Item | null {
  return items.reduce<Item | null>((best, current) => {
    if (!best) return current;
    return scoreItem(current, style) > scoreItem(best, style) ? current : best;
  }, null);
}
export function normalizeUpgradeName(name: string): string {
  let cleaned = name.toLowerCase().trim();
  cleaned = cleaned.replace(/\s*\((?:i|ei|or|g|t|u|unf|l|p\+?\+?)\)\s*$/i, "");
  cleaned = cleaned.replace(/\s+\d+$/i, "");
  return cleaned.trim();
}
