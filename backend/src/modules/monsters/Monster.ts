export interface MonsterStats {
  attack?: number;
  strength?: number;
  defence: number;
  magic: number;
  ranged: number;
  stab_def?: number;
  slash_def?: number;
  crush_def?: number;
  magic_def: number;
  ranged_def: number;
  hitpoints: number;
}

export interface Monster {
  id: number;
  name: string;
  combatLvl: number;
  stats: MonsterStats;
}
