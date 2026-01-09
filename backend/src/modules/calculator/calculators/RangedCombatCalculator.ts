import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Monster } from "../../monsters/Monster";
import type { CombatCalculator, CombatMetrics, EquipmentBonuses, SetMultipliers } from "./types";

/**
 * Calculate Twisted Bow accuracy and damage multipliers based on target's Magic level.
 * The bow scales with the higher of the target's Magic level or Magic accuracy.
 * Formulas from Mod Kieren: https://twitter.com/JagexKieren/status/869214311675285505
 *
 * @param monsterMagic - The higher of monster's Magic level or Magic accuracy
 * @param magicCap - 250 outside CoX/ToA, 350 inside (default 250)
 * @returns Object with accuracy and damage multipliers (e.g., 1.4 = 140%)
 */
export function getTwistedBowMultipliers(
  monsterMagic: number,
  magicCap: number = 250
): { accuracy: number; damage: number } {
  const magic = Math.min(monsterMagic, magicCap);
  const m = (3 * magic) / 10;

  const accuracyRaw = 140 + (10 * (m - 10)) / 100 - Math.pow(m - 100, 2) / 100;
  const accuracyPercent = Math.max(0, Math.min(140, accuracyRaw));

  const damageRaw = 250 + (10 * (m - 14)) / 100 - Math.pow(m - 140, 2) / 100;
  const damagePercent = Math.max(0, Math.min(250, damageRaw));

  return {
    accuracy: accuracyPercent / 100,
    damage: damagePercent / 100,
  };
}

export class RangedCombatCalculator implements CombatCalculator {
  computeMetrics(
    loadout: LoadoutRecommendation[],
    input: CalculateLoadoutInput,
    monster: Monster,
    bonuses: EquipmentBonuses,
    setMultipliers: SetMultipliers
  ): CombatMetrics {
    const modifiers = input.modifiers ?? {};
    const attackStyle = input.attackStyle || "RAPID";

    const weaponItem = loadout.find((l) => l.slot === "weapon")?.item;

    let twistedBowAccuracyMult = 1;
    let twistedBowDamageMult = 1;
    if (weaponItem?.name?.toLowerCase().includes("twisted bow")) {
      const monsterMagic = Math.max(monster.stats.magic ?? 0, monster.stats.magic_def ?? 0);
      const tbowMults = getTwistedBowMultipliers(monsterMagic);
      twistedBowAccuracyMult = tbowMults.accuracy;
      twistedBowDamageMult = tbowMults.damage;
    }

    let styleAttackBonus = 0;
    if (attackStyle === "ACCURATE") styleAttackBonus = 3;

    const effectiveAttackLevel = Math.floor(
      (input.stats.ranged + styleAttackBonus + 8) *
        (modifiers.accuracyMultiplier ?? 1) *
        setMultipliers.accuracyMultiplier
    );
    const baseAttackRoll = effectiveAttackLevel * (bonuses.attack_ranged + 64);
    const attackRoll = Math.floor(baseAttackRoll * twistedBowAccuracyMult);

    const monsterDefenceLevel = monster.stats.defence ?? 1;
    const monsterRangedDefence = monster.stats.ranged_def ?? 0;
    const defenceRoll = (monsterDefenceLevel + 9) * (monsterRangedDefence + 64);

    let hitChance: number;
    if (attackRoll > defenceRoll) {
      hitChance = 1 - (defenceRoll + 2) / (2 * (attackRoll + 1));
    } else {
      hitChance = attackRoll / (2 * (defenceRoll + 1));
    }

    const effectiveStrength = Math.floor(
      (input.stats.ranged + 8) * setMultipliers.strengthMultiplier
    );
    const baseMaxHit = Math.floor((effectiveStrength * (bonuses.ranged_strength + 64) + 320) / 640);
    const maxHit = Math.floor(
      baseMaxHit * (modifiers.rangedStrengthMultiplier ?? 1) * twistedBowDamageMult
    );

    let attackSpeedTicks =
      (weaponItem && input.attackSpeedOverrides?.[weaponItem.id]) ??
      weaponItem?.stats?.attack_speed ??
      bonuses.attack_speed ??
      4;

    if (attackStyle === "RAPID") {
      attackSpeedTicks = Math.max(1, attackSpeedTicks - 1);
    }

    const attackIntervalSeconds = (attackSpeedTicks || 4) * 0.6;
    const averageDamagePerHit = (maxHit + 1) / 2;
    const dps = (hitChance * averageDamagePerHit) / attackIntervalSeconds;

    return {
      hitChance: Math.max(0, Math.min(1, hitChance)),
      maxHit,
      dps,
    };
  }
}
