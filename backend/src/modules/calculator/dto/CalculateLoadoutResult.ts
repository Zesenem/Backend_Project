import type { EquipmentSlot, Item } from "@/modules/items/Item";

export interface LoadoutRecommendation {
  slot: EquipmentSlot | string;
  item: Item;
}

export interface UpgradeSuggestion {
  slot: EquipmentSlot | string;
  currentItem?: Item | null;
  upgradeItem: Item;
  gain: number;
  dpsGain?: number | null;
  cost?: number | null;
  efficiency?: number | null;
  hitChanceDelta?: number | null;
}

export interface CalculateLoadoutResult {
  monsterId: number;
  combatStyle: string;
  loadout: LoadoutRecommendation[];
  metrics: {
    hitChance: number;
    maxHit: number;
    dps: number;
  };
  score: number;
  upgrades: UpgradeSuggestion[];
}
