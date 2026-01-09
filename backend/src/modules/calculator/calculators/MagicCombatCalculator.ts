import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Monster } from "../../monsters/Monster";
import type { Item } from "../../items/Item";
import type { CombatCalculator, CombatMetrics, EquipmentBonuses, SetMultipliers } from "./types";

export class MagicCombatCalculator implements CombatCalculator {
  computeMetrics(
    loadout: LoadoutRecommendation[],
    input: CalculateLoadoutInput,
    monster: Monster,
    bonuses: EquipmentBonuses,
    setMultipliers: SetMultipliers
  ): CombatMetrics {
    const modifiers = input.modifiers ?? {};

    const effectiveAttackLevel = Math.floor(
      (input.stats.magic + 8) *
        (modifiers.accuracyMultiplier ?? 1) *
        setMultipliers.accuracyMultiplier
    );
    const attackRoll = effectiveAttackLevel * (bonuses.attack_magic + 64);

    const monsterDefenceLevel = monster.stats.defence ?? 1;
    const monsterMagicDefence = monster.stats.magic_def ?? 0;
    const defenceRoll = (monsterDefenceLevel + 9) * (monsterMagicDefence + 64);

    let hitChance: number;
    if (attackRoll > defenceRoll) {
      hitChance = 1 - (defenceRoll + 2) / (2 * (attackRoll + 1));
    } else {
      hitChance = attackRoll / (2 * (defenceRoll + 1));
    }

    const weapon = loadout.find((l) => l.slot === "weapon")?.item;
    const maxHit = this.calculateMagicMaxHit(
      input.stats.magic,
      bonuses.magic_damage ?? 0,
      weapon,
      modifiers,
      setMultipliers
    );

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


  private calculateMagicMaxHit(
    magicLevel: number,
    magicDamageBonus: number,
    weapon: Item | undefined,
    modifiers: { magicDamageMultiplier?: number },
    setMultipliers: { magicDamageMultiplier: number }
  ): number {
    const weaponName = weapon?.name?.toLowerCase() ?? "";

    let baseMaxHit = 1;
    let isPoweredStaff = false;
    let effectiveMagicDamageBonus = magicDamageBonus;

    if (weaponName.includes("tumeken")) {
      baseMaxHit = Math.floor(magicLevel / 3) + 1;
      effectiveMagicDamageBonus = magicDamageBonus * 3;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("sanguinesti")) {
      baseMaxHit = Math.floor(magicLevel / 3) - 1;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("trident of the swamp")) {
      baseMaxHit = Math.floor(magicLevel / 3) - 2;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("trident of the seas")) {
      baseMaxHit = Math.floor(magicLevel / 3) - 5;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("warped sceptre")) {
      baseMaxHit = Math.floor((8 + magicLevel) / 3) - 8;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("dawnbringer")) {
      baseMaxHit = 35;
      isPoweredStaff = true;
    }
    else if (weaponName.includes("accursed") || weaponName.includes("thammaron")) {
      baseMaxHit = Math.floor(magicLevel / 3) - 2;
      isPoweredStaff = true;
    }

    if (isPoweredStaff) {
      const magicDamageMult =
        (1 + effectiveMagicDamageBonus / 100) *
        (modifiers.magicDamageMultiplier ?? 1) *
        setMultipliers.magicDamageMultiplier;

      return Math.max(1, Math.floor(baseMaxHit * magicDamageMult));
    }

    const effectiveMagic = magicLevel + 8;
    const magicDamageMult =
      (1 + magicDamageBonus / 100) *
      (modifiers.magicDamageMultiplier ?? 1) *
      setMultipliers.magicDamageMultiplier;

    return Math.max(1, Math.floor((effectiveMagic / 3) * magicDamageMult));
  }
}
