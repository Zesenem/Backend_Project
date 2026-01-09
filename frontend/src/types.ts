export type CombatStyle = "STAB" | "SLASH" | "CRUSH" | "RANGED" | "MAGIC";
export type AttackStyle = "ACCURATE" | "RAPID" | "LONGRANGE" | "CONTROLLED" | "";

export interface Item {
  id: number;
  name: string;
  slot: string;
  icon?: string;
  stats?: {
    attack_stab?: number;
    attack_slash?: number;
    attack_crush?: number;
    attack_magic?: number;
    attack_ranged?: number;
    defence_stab?: number;
    defence_slash?: number;
    defence_crush?: number;
    defence_magic?: number;
    defence_ranged?: number;
    melee_strength?: number;
    ranged_strength?: number;
    magic_damage?: number;
    attack_speed?: number;
    two_handed?: boolean;
  };
}

export interface LoadoutEntry {
  slot: string;
  item: Item;
}

export interface Upgrade {
  slot: string;
  currentItem?: Item | null;
  upgradeItem: Item;
  gain: number;
  dpsGain?: number | null;
  cost?: number | null;
  efficiency?: number | null;
  hitChanceDelta?: number | null;
}

export interface Metrics {
  hitChance: number;
  maxHit: number;
  dps: number;
}

export interface MonsterSummary {
  id: number;
  name: string;
  stats?: {
    hitpoints?: number;
    defence?: number;
    magic_def?: number;
    ranged_def?: number;
    stab_def?: number;
    slash_def?: number;
    crush_def?: number;
    magic?: number;
    ranged?: number;
  };
}

export interface AuthUser {
  userId: string;
  email?: string;
  playerName?: string | null;
}
