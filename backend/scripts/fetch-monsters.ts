import fs from "fs";
import path from "path";

type OsrsBoxMonster = {
  id: number;
  name: string;
  combatlevel?: number;
  combat_level?: number;
  hitpoints?: number;
  attacklevel?: number;
  attack_level?: number;
  strengthlevel?: number;
  strength_level?: number;
  defencelevel?: number;
  defence_level?: number;
  magiclevel?: number;
  magic_level?: number;
  rangedlevel?: number;
  ranged_level?: number;
  defence_stab?: number;
  defence_slash?: number;
  defence_crush?: number;
  defence_magic?: number;
  defence_ranged?: number;
};

async function main() {
  const url =
    "https://raw.githubusercontent.com/osrsbox/osrsbox-db/master/docs/monsters-complete.json";
  const res = await fetch(url, { headers: { "User-Agent": "GearSage/1.0" } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch monsters dataset: ${res.status} ${text}`);
  }

  const all = (await res.json()) as Record<string, OsrsBoxMonster>;
  const monsters = Object.values(all)
    .filter((m) => m && typeof m.id === "number" && m.name)
    .map((m) => {
      const defStab = m.defence_stab ?? 0;
      const defSlash = m.defence_slash ?? 0;
      const defCrush = m.defence_crush ?? 0;
      const defMagic = m.defence_magic ?? 0;
      const defRanged = m.defence_ranged ?? 0;
      const defLevel = m.defencelevel ?? m.defence_level ?? 0;
      const attLevel = m.attacklevel ?? m.attack_level ?? 0;
      const strLevel = m.strengthlevel ?? m.strength_level ?? 0;
      const magLevel = m.magiclevel ?? m.magic_level ?? 0;
      const rngLevel = m.rangedlevel ?? m.ranged_level ?? 0;

      const defence = Math.max(defStab, defSlash, defCrush, defLevel);
      const magic_def = defMagic || defLevel;
      const ranged_def = defRanged || defLevel;

      return {
        id: m.id,
        name: m.name,
        combatLvl: m.combatlevel ?? m.combat_level ?? 0,
        stats: {
          hitpoints: m.hitpoints ?? 0,
          attack: attLevel,
          strength: strLevel,
          magic: magLevel,
          ranged: rngLevel,
          defence,
          stab_def: defStab,
          slash_def: defSlash,
          crush_def: defCrush,
          magic_def,
          ranged_def,
        },
      };
    });

  const outPath = path.join(process.cwd(), "data", "wiki", "monsters.json");
  fs.writeFileSync(outPath, JSON.stringify(monsters, null, 2), "utf-8");
  console.log(`Wrote ${monsters.length} monsters to ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
