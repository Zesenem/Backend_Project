import type { Item } from "../../items/Item";

export type AmmoType =
  | "arrows"
  | "bolts"
  | "javelins"
  | "darts"
  | "bolt_racks"
  | "antler_bolts"
  | "none";


export function getAmmoTypeForWeapon(weapon: Item): AmmoType {
  const name = weapon.name.toLowerCase();

  if (name.includes("chinchompa") || name.includes("knife") || name.includes("thrown")) {
    return "none";
  }
  if (
    name.includes("crystal bow") ||
    name.includes("bow of faerdhinen") ||
    name.includes("craw's bow") ||
    name.includes("webweaver bow")
  ) {
    return "none";
  }

  if (name.includes("karil")) return "bolt_racks";
  if (name.includes("hunter's crossbow") || name === "hunter crossbow") return "antler_bolts";

  if (name.includes("ballista")) return "javelins";
  if (name.includes("crossbow")) return "bolts";
  if (name.includes("blowpipe")) return "darts";
  if (name.includes("bow")) return "arrows";

  return "none";
}


export function getCrossbowBoltTier(weapon: Item): number | undefined {
  const name = weapon.name.toLowerCase();

  if (name.includes("dragon crossbow") || name.includes("armadyl") || name.includes("zaryte")) {
    return undefined;
  }
  if (name.includes("dragon hunter crossbow")) return undefined;

  if (name.includes("rune crossbow")) return 61;
  if (name.includes("adamant crossbow")) return 46;
  if (name.includes("mithril crossbow")) return 36;
  if (name.includes("steel crossbow")) return 31;
  if (name.includes("iron crossbow")) return 26;
  if (name.includes("bronze crossbow")) return 16;
  if (name.includes("dorgeshuun")) return 28; 

  return undefined;
}


export function getBoltTierLevel(ammo: Item): number {
  const name = ammo.name.toLowerCase();
  if (name.includes("dragon bolt") || name.includes("dragonstone")) return 64;
  if (name.includes("onyx")) return 64;
  if (name.includes("diamond")) return 61;
  if (name.includes("ruby")) return 46;
  if (name.includes("emerald")) return 36;
  if (name.includes("sapphire")) return 36;
  if (name.includes("topaz")) return 31;
  if (name.includes("pearl")) return 31;
  if (name.includes("jade")) return 31;
  if (name.includes("opal")) return 16;
  if (name.includes("runite") || name.includes("rune bolt")) return 61;
  if (name.includes("adamant")) return 46;
  if (name.includes("mithril")) return 36;
  if (name.includes("steel")) return 31;
  if (name.includes("iron")) return 26;
  if (name.includes("bronze")) return 16;
  if (name.includes("broad")) return 55;
  if (name.includes("amethyst")) return 61;
  if (name.includes("bone bolt")) return 28;
  return 1;
}


export function isAmmoCompatible(ammo: Item, ammoType: AmmoType, weapon?: Item): boolean {
  const name = ammo.name.toLowerCase();

  if (ammoType === "bolt_racks") {
    return name.includes("bolt rack");
  }
  if (ammoType === "antler_bolts") {
    return name.includes("antler bolt");
  }

  if (ammoType === "arrows") return name.includes("arrow");
  if (ammoType === "javelins") return name.includes("javelin");
  if (ammoType === "darts") return name.includes("dart");

  if (ammoType === "bolts") {
    if (!name.includes("bolt")) return false;
    if (name.includes("bolt rack") || name.includes("antler")) return false;

    if (weapon) {
      const maxBoltTier = getCrossbowBoltTier(weapon);
      if (maxBoltTier !== undefined) {
        const boltTier = getBoltTierLevel(ammo);
        return boltTier <= maxBoltTier;
      }
    }
    return true;
  }

  return false;
}


export function pickBestAmmoForWeapon(
  weapon: Item | null,
  ammoPool: Item[],
  scoreItem: (item: Item) => number
): Item | null {
  if (!weapon) return null;
  const ammoType = getAmmoTypeForWeapon(weapon);
  if (ammoType === "none") return null;

  const compatible = ammoPool.filter((ammo) => isAmmoCompatible(ammo, ammoType, weapon));
  if (compatible.length === 0) return null;

  return compatible.reduce<Item | null>((best, current) => {
    if (!best) return current;
    return scoreItem(current) > scoreItem(best) ? current : best;
  }, null);
}


export function getBestAmmoScore(
  weapon: Item,
  ammoPool: Item[],
  scoreItem: (item: Item) => number
): number {
  const ammo = pickBestAmmoForWeapon(weapon, ammoPool, scoreItem);
  return ammo ? scoreItem(ammo) : 0;
}
