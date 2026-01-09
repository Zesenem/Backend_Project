import type { CalculateLoadoutInput, CombatStyle } from "./dto/CalculateLoadoutInput";
import type {
  CalculateLoadoutResult,
  LoadoutRecommendation,
  UpgradeSuggestion,
} from "./dto/CalculateLoadoutResult";
import type { Item } from "../items/Item";
import type { Monster } from "../monsters/Monster";
import type { CombatMetrics } from "./calculators/types";

import { MeleeCombatCalculator, isMeleeStyle } from "./calculators/MeleeCombatCalculator";
import { RangedCombatCalculator } from "./calculators/RangedCombatCalculator";
import { MagicCombatCalculator } from "./calculators/MagicCombatCalculator";
import { aggregateEquipmentBonuses } from "./utils/equipmentBonuses";
import { computeSetMultipliers } from "./utils/setBonuses";
import {
  getAmmoTypeForWeapon,
  isAmmoCompatible,
  pickBestAmmoForWeapon,
  getBestAmmoScore,
} from "./utils/ammoCompatibility";
import {
  EQUIPMENT_SLOTS,
  scoreItem,
  getAttackSpeed,
  groupBySlot,
  meetsRequirements,
  pickBestForSlot,
  normalizeUpgradeName,
} from "./utils/itemScoring";

const UPGRADE_OPTIONS_PER_SLOT = 5;

export class LoadoutOptimizer {
  private meleeCalculator = new MeleeCombatCalculator();
  private rangedCalculator = new RangedCombatCalculator();
  private magicCalculator = new MagicCombatCalculator();

  optimize(params: {
    input: CalculateLoadoutInput;
    items: Item[];
    monster: Monster;
    prices?: Record<number, number>;
  }): CalculateLoadoutResult {
    const { input, items, monster, prices } = params;
    const bankMap = new Map<number, number>(
      input.bank.filter((b) => b.quantity > 0).map((b) => [b.itemId, b.quantity])
    );

    const meetsReq = (item: Item) => bankMap.has(item.id) && meetsRequirements(input.stats, item);

    const usableOwned = items.filter((item) => meetsReq(item));

    const groupedOwned = groupBySlot(usableOwned);
    const groupedAll = groupBySlot(items.filter((i) => meetsRequirements(input.stats, i)));

    const recommendations: LoadoutRecommendation[] = [];
    const upgrades: UpgradeSuggestion[] = [];

    const ownedWeapons = groupedOwned["weapon"] ?? [];
    const overallWeapons = groupedAll["weapon"] ?? [];
    const ownedAmmo = groupedOwned["ammo"] ?? [];
    const overallAmmo = groupedAll["ammo"] ?? [];
    const activeSlots =
      input.combatStyle === "RANGED"
        ? [...EQUIPMENT_SLOTS]
        : EQUIPMENT_SLOTS.filter((slot) => slot !== "ammo");

    const bestOwnedShield = pickBestForSlot(groupedOwned["shield"] ?? [], input.combatStyle);
    const bestOverallShield = pickBestForSlot(groupedAll["shield"] ?? [], input.combatStyle);
    const bestOwnedShieldScore = bestOwnedShield
      ? scoreItem(bestOwnedShield, input.combatStyle)
      : 0;
    const bestOverallShieldScore = bestOverallShield
      ? scoreItem(bestOverallShield, input.combatStyle)
      : 0;

    const preliminaryOtherGear: LoadoutRecommendation[] = [];
    for (const slot of activeSlots) {
      if (slot === "weapon" || slot === "ammo") continue;
      const slotItems = groupedOwned[slot] ?? [];
      const best = pickBestForSlot(slotItems, input.combatStyle);
      if (best) preliminaryOtherGear.push({ slot, item: best });
    }

    const bestOwnedWeapon = this.pickBestWeapon(
      ownedWeapons,
      input.combatStyle,
      bestOwnedShieldScore,
      input.attackStyle,
      ownedAmmo,
      input,
      monster,
      preliminaryOtherGear
    );

    const preliminaryOverallGear: LoadoutRecommendation[] = [];
    for (const slot of activeSlots) {
      if (slot === "weapon" || slot === "ammo") continue;
      const slotItems = groupedAll[slot] ?? [];
      const best = pickBestForSlot(slotItems, input.combatStyle);
      if (best) preliminaryOverallGear.push({ slot, item: best });
    }

    const bestOverallWeapon = this.pickBestWeapon(
      overallWeapons,
      input.combatStyle,
      bestOverallShieldScore,
      input.attackStyle,
      overallAmmo,
      input,
      monster,
      preliminaryOverallGear
    );

    const scoreWeapon = (weapon: Item, ammoPool: Item[]) => {
      const scoreItemFn = (item: Item) => scoreItem(item, "RANGED");
      const ammoScore =
        input.combatStyle === "RANGED" ? getBestAmmoScore(weapon, ammoPool, scoreItemFn) : 0;
      if (input.combatStyle === "RANGED") {
        const ammoType = getAmmoTypeForWeapon(weapon);
        if (ammoType !== "none" && ammoScore === 0) return -Infinity;
      }
      const speed = getAttackSpeed(weapon, input.combatStyle, input.attackStyle);
      return (
        (scoreItem(weapon, input.combatStyle) + ammoScore) / speed +
        (weapon.stats?.two_handed ? 0 : bestOwnedShieldScore)
      );
    };

    const scoreItemFn = (item: Item) => scoreItem(item, "RANGED");
    const bestOwnedAmmo =
      input.combatStyle === "RANGED"
        ? pickBestAmmoForWeapon(bestOwnedWeapon, ownedAmmo, scoreItemFn)
        : null;
    const ownedWeaponAmmoType = bestOwnedWeapon ? getAmmoTypeForWeapon(bestOwnedWeapon) : "none";

    for (const slot of activeSlots) {
      const owned = groupedOwned[slot] ?? [];
      const overall = groupedAll[slot] ?? [];

      const bestOwned =
        slot === "weapon"
          ? bestOwnedWeapon
          : slot === "ammo" && input.combatStyle === "RANGED"
          ? pickBestAmmoForWeapon(bestOwnedWeapon, ownedAmmo, scoreItemFn)
          : pickBestForSlot(owned, input.combatStyle);

      if (bestOwned) {
        recommendations.push({ slot, item: bestOwned });
      }

      const bestOwnedScore =
        slot === "weapon"
          ? bestOwnedWeapon
            ? scoreWeapon(bestOwnedWeapon, overallAmmo)
            : 0
          : slot === "ammo"
          ? bestOwnedAmmo
            ? scoreItem(bestOwnedAmmo, "RANGED")
            : 0
          : bestOwned
          ? scoreItem(bestOwned, input.combatStyle)
          : 0;

      const candidates =
        slot === "ammo"
          ? bestOwnedWeapon && ownedWeaponAmmoType !== "none"
            ? overall.filter((ammo) => isAmmoCompatible(ammo, ownedWeaponAmmoType, bestOwnedWeapon))
            : []
          : overall;

      const slotUpgrades = candidates
        .filter((item) => !bestOwned || item.id !== bestOwned.id)
        .map((item) => {
          const candidateScore =
            slot === "weapon"
              ? scoreWeapon(item, overallAmmo)
              : slot === "ammo"
              ? scoreItem(item, "RANGED")
              : scoreItem(item, input.combatStyle);
          if (!Number.isFinite(candidateScore)) return null;
          const gain = candidateScore - bestOwnedScore;
          if (gain <= 0) return null;
          const cost = prices?.[item.id] ?? null;
          return {
            slot,
            currentItem: slot === "ammo" ? bestOwnedAmmo ?? null : bestOwned ?? null,
            upgradeItem: item,
            gain,
            cost,
            efficiency: cost && cost > 0 ? gain / cost : null,
          } as UpgradeSuggestion;
        })
        .filter((u): u is UpgradeSuggestion => !!u)
        .sort((a, b) => b.gain - a.gain)
        .slice(0, UPGRADE_OPTIONS_PER_SLOT);

      upgrades.push(...slotUpgrades);
    }

    const weapon = recommendations.find((r) => r.slot === "weapon")?.item;
    if (weapon?.stats?.two_handed) {
      const shieldIndex = recommendations.findIndex((r) => r.slot === "shield");
      if (shieldIndex >= 0) recommendations.splice(shieldIndex, 1);
    }

    const metrics = this.computeMetrics(recommendations, input, monster);
    const deduped = new Map<string, UpgradeSuggestion>();
    for (const upgrade of upgrades) {
      const statsKey = JSON.stringify(upgrade.upgradeItem.stats ?? {});
      const key = `${upgrade.slot}|${normalizeUpgradeName(upgrade.upgradeItem.name)}|${statsKey}`;
      const existing = deduped.get(key);
      if (!existing || upgrade.gain > existing.gain) {
        deduped.set(key, upgrade);
      }
    }
    const uniqueUpgrades = Array.from(deduped.values());
    uniqueUpgrades.sort((a, b) => {
      if (a.efficiency == null && b.efficiency == null) return b.gain - a.gain;
      if (a.efficiency == null) return 1;
      if (b.efficiency == null) return -1;
      return b.efficiency - a.efficiency;
    });
    const baseHitChance = metrics.hitChance;
    const baseDps = metrics.dps;
    const currentWeapon = recommendations.find((r) => r.slot === "weapon")?.item;
    const upgradesWithDpsGain = uniqueUpgrades.map((upgrade) => {
      if (upgrade.slot === "shield" && currentWeapon?.stats?.two_handed) {
        return { ...upgrade, hitChanceDelta: null, dpsGain: null, efficiency: null };
      }
      const upgradedLoadout = recommendations
        .filter((rec) => {
          if (rec.slot === upgrade.slot) return false;
          if (upgrade.slot === "weapon" && upgrade.upgradeItem.stats?.two_handed) {
            return rec.slot !== "shield";
          }
          return true;
        })
        .concat({ slot: upgrade.slot, item: upgrade.upgradeItem });
      const upgradedMetrics = this.computeMetrics(upgradedLoadout, input, monster);
      const dpsGain = upgradedMetrics.dps - baseDps;
      const cost = upgrade.cost;
      const efficiency = cost && cost > 0 && dpsGain > 0 ? dpsGain / cost : null;
      return {
        ...upgrade,
        hitChanceDelta: upgradedMetrics.hitChance - baseHitChance,
        dpsGain,
        efficiency,
      };
    });

    upgradesWithDpsGain.sort((a, b) => {
      if (a.efficiency == null && b.efficiency == null) {
        return (b.dpsGain ?? b.gain) - (a.dpsGain ?? a.gain);
      }
      if (a.efficiency == null) return 1;
      if (b.efficiency == null) return -1;
      return b.efficiency - a.efficiency;
    });

    return {
      monsterId: input.monsterId,
      combatStyle: input.combatStyle,
      loadout: recommendations,
      metrics,
      score: metrics.dps,
      upgrades: upgradesWithDpsGain,
    };
  }

  private pickBestWeapon(
    items: Item[],
    style: CombatStyle,
    shieldScore: number,
    attackStyle: CalculateLoadoutInput["attackStyle"] | undefined,
    ammoPool: Item[] = [],
    input?: CalculateLoadoutInput,
    monster?: Monster,
    otherGear?: LoadoutRecommendation[]
  ): Item | null {
    if (input && monster && style === "RANGED") {
      return this.pickBestRangedWeaponByDps(items, ammoPool, input, monster, otherGear ?? []);
    }

    const scoreItemFn = (item: Item) => scoreItem(item, "RANGED");

    return items.reduce<Item | null>((best, current) => {
      const currentAmmoScore =
        style === "RANGED" ? getBestAmmoScore(current, ammoPool, scoreItemFn) : 0;
      if (style === "RANGED") {
        const ammoType = getAmmoTypeForWeapon(current);
        if (ammoType !== "none" && currentAmmoScore === 0) {
          return best;
        }
      }
      const currentSpeed = getAttackSpeed(current, style, attackStyle);
      const currentScore =
        (scoreItem(current, style) + currentAmmoScore) / currentSpeed +
        (current.stats?.two_handed ? 0 : shieldScore);
      if (!best) return current;
      const bestAmmoScore = style === "RANGED" ? getBestAmmoScore(best, ammoPool, scoreItemFn) : 0;
      const bestSpeed = getAttackSpeed(best, style, attackStyle);
      const bestScore =
        (scoreItem(best, style) + bestAmmoScore) / bestSpeed +
        (best.stats?.two_handed ? 0 : shieldScore);
      return currentScore > bestScore ? current : best;
    }, null);
  }

  private pickBestRangedWeaponByDps(
    weapons: Item[],
    ammoPool: Item[],
    input: CalculateLoadoutInput,
    monster: Monster,
    otherGear: LoadoutRecommendation[]
  ): Item | null {
    let bestWeapon: Item | null = null;
    let bestDps = -Infinity;
    const scoreItemFn = (item: Item) => scoreItem(item, "RANGED");

    for (const weapon of weapons) {
      const ammoType = getAmmoTypeForWeapon(weapon);
      const bestAmmo = pickBestAmmoForWeapon(weapon, ammoPool, scoreItemFn);

      if (ammoType !== "none" && !bestAmmo) continue;

      const testLoadout: LoadoutRecommendation[] = [
        ...otherGear.filter((g) => g.slot !== "weapon" && g.slot !== "ammo" && g.slot !== "shield"),
        { slot: "weapon", item: weapon },
      ];
      if (bestAmmo) {
        testLoadout.push({ slot: "ammo", item: bestAmmo });
      }
      if (!weapon.stats?.two_handed) {
        const shield = otherGear.find((g) => g.slot === "shield");
        if (shield) testLoadout.push(shield);
      }

      const metrics = this.computeMetrics(testLoadout, input, monster);
      if (metrics.dps > bestDps) {
        bestDps = metrics.dps;
        bestWeapon = weapon;
      }
    }

    return bestWeapon;
  }

  private computeMetrics(
    loadout: LoadoutRecommendation[],
    input: CalculateLoadoutInput,
    monster: Monster
  ): CombatMetrics {
    const bonuses = aggregateEquipmentBonuses(loadout);
    const setMultipliers = computeSetMultipliers(loadout, input);

    if (isMeleeStyle(input.combatStyle)) {
      return this.meleeCalculator.computeMetrics(loadout, input, monster, bonuses, setMultipliers);
    } else if (input.combatStyle === "RANGED") {
      return this.rangedCalculator.computeMetrics(loadout, input, monster, bonuses, setMultipliers);
    } else {
      return this.magicCalculator.computeMetrics(loadout, input, monster, bonuses, setMultipliers);
    }
  }
}
