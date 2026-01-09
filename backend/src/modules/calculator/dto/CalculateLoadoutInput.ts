export type CombatStyle = "STAB" | "SLASH" | "CRUSH" | "RANGED" | "MAGIC";
export type AttackStyle = "ACCURATE" | "RAPID" | "LONGRANGE" | "CONTROLLED";

export interface CalculateLoadoutInput {
  stats: {
    attack: number;
    strength: number;
    defence: number;
    ranged: number;
    magic: number;
    prayer: number;
  };

  monsterId: number;
  combatStyle: CombatStyle;
  attackStyle?: AttackStyle;

  modifiers?: {
    accuracyMultiplier?: number;
    meleeStrengthMultiplier?: number;
    rangedStrengthMultiplier?: number;
    magicDamageMultiplier?: number;
  };

  context?: {
    onSlayerTask?: boolean;
    targetIsUndead?: boolean;
  };

  attackSpeedOverrides?: Record<number, number>;

  bank: {
    itemId: number;
    quantity: number;
  }[];
}
