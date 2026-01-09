import type { LoadoutRecommendation } from "../dto/CalculateLoadoutResult";
import type { EquipmentBonuses } from "../calculators/types";


export function aggregateEquipmentBonuses(loadout: LoadoutRecommendation[]): EquipmentBonuses {
  return loadout.reduce(
    (acc, rec) => {
      const s = rec.item.stats || {};
      acc.attack_stab += s.attack_stab ?? 0;
      acc.attack_slash += s.attack_slash ?? 0;
      acc.attack_crush += s.attack_crush ?? 0;
      acc.attack_magic += s.attack_magic ?? 0;
      acc.attack_ranged += s.attack_ranged ?? 0;
      acc.melee_strength += s.melee_strength ?? 0;
      acc.ranged_strength += s.ranged_strength ?? 0;
      acc.magic_damage += s.magic_damage ?? 0;
      acc.attack_speed =
        rec.item.slot === "weapon" ? s.attack_speed ?? acc.attack_speed : acc.attack_speed;
      return acc;
    },
    {
      attack_stab: 0,
      attack_slash: 0,
      attack_crush: 0,
      attack_magic: 0,
      attack_ranged: 0,
      melee_strength: 0,
      ranged_strength: 0,
      magic_damage: 0,
      attack_speed: 4,
    }
  );
}
