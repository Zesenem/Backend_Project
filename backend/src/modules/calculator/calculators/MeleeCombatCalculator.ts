import type { CalculateLoadoutInput, CombatStyle } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Monster } from "../../monsters/Monster";
import type { CombatCalculator, CombatMetrics, EquipmentBonuses, SetMultipliers } from "./types";

export class MeleeCombatCalculator implements CombatCalculator {
  computeMetrics(
    loadout: LoadoutRecommendation[],
    input: CalculateLoadoutInput,
    monster: Monster,
    bonuses: EquipmentBonuses,
    setMultipliers: SetMultipliers
  ): CombatMetrics {
    const style = input.combatStyle as "STAB" | "SLASH" | "CRUSH";
    const modifiers = input.modifiers ?? {};
    const attackStyle = input.attackStyle;

    let styleAttackBonus = 0;
    let styleStrengthBonus = 0;
    if (attackStyle === "ACCURATE") styleAttackBonus = 3;
    else if (attackStyle === "CONTROLLED") {
      styleAttackBonus = 1;
      styleStrengthBonus = 1;
    }

    const attackBonus =
      style === "STAB"
        ? bonuses.attack_stab
        : style === "SLASH"
        ? bonuses.attack_slash
        : bonuses.attack_crush;

    const effectiveAttackLevel = Math.floor(
      (input.stats.attack + styleAttackBonus + 8) *
        (modifiers.accuracyMultiplier ?? 1) *
        setMultipliers.accuracyMultiplier
    );
    const attackRoll = effectiveAttackLevel * (attackBonus + 64);

    const monsterDefenceLevel = monster.stats.defence ?? 1;
    const monsterStyleDefenceBonus =
      style === "STAB" && monster.stats.stab_def !== undefined
        ? monster.stats.stab_def
        : style === "SLASH" && monster.stats.slash_def !== undefined
        ? monster.stats.slash_def
        : style === "CRUSH" && monster.stats.crush_def !== undefined
        ? monster.stats.crush_def
        : 0;
    const defenceRoll = (monsterDefenceLevel + 9) * (monsterStyleDefenceBonus + 64);

    let hitChance: number;
    if (attackRoll > defenceRoll) {
      hitChance = 1 - (defenceRoll + 2) / (2 * (attackRoll + 1));
    } else {
      hitChance = attackRoll / (2 * (defenceRoll + 1));
    }

    const effectiveStrength = Math.floor(
      (input.stats.strength + styleStrengthBonus + 8) * setMultipliers.strengthMultiplier
    );
    const baseMaxHit = Math.floor((effectiveStrength * (bonuses.melee_strength + 64) + 320) / 640);
    const maxHit = Math.floor(baseMaxHit * (modifiers.meleeStrengthMultiplier ?? 1));

    const weaponItem = loadout.find((l) => l.slot === "weapon")?.item;
    const attackSpeedTicks =
      (weaponItem && input.attackSpeedOverrides?.[weaponItem.id]) ??
      weaponItem?.stats?.attack_speed ??
      bonuses.attack_speed ??
      4;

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

export function isMeleeStyle(style: CombatStyle): boolean {
  return style === "STAB" || style === "SLASH" || style === "CRUSH";
}
