export type EquipmentSlot =
  | "head"
  | "cape"
  | "neck"
  | "ammo"
  | "weapon"
  | "shield"
  | "body"
  | "legs"
  | "hands"
  | "feet"
  | "ring";

export interface ItemRequirements {
  attack?: number;
  strength?: number;
  defence?: number;
  ranged?: number;
  magic?: number;
  prayer?: number;
}

export interface EquipmentBonuses {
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
}

export interface Item {
  id: number;
  name: string;
  slot: EquipmentSlot | string;
  isMembers: boolean;
  tradeable: boolean;
  icon?: string | null;
  price?: number | null;
  priceUpdatedAt?: Date | null;
  stats: EquipmentBonuses;
  requirements?: ItemRequirements | null;
}
