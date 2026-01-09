import type { CalculateLoadoutInput } from "../dto/CalculateLoadoutInput";
import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { Monster } from "../../monsters/Monster";

export interface CombatMetrics {
  hitChance: number;
  maxHit: number;
  dps: number;
}

export interface EquipmentBonuses {
  attack_stab: number;
  attack_slash: number;
  attack_crush: number;
  attack_magic: number;
  attack_ranged: number;
  melee_strength: number;
  ranged_strength: number;
  magic_damage: number;
  attack_speed: number;
}

export interface SetMultipliers {
  accuracyMultiplier: number;
  strengthMultiplier: number;
  magicDamageMultiplier: number;
}

export interface CombatCalculator {
  computeMetrics(
    loadout: LoadoutRecommendation[],
    input: CalculateLoadoutInput,
    monster: Monster,
    bonuses: EquipmentBonuses,
    setMultipliers: SetMultipliers
  ): CombatMetrics;
}
