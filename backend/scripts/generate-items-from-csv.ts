import fs from "fs";
import path from "path";

type ItemEntry = {
  id: number;
  name: string;
  members: boolean;
  tradeable: boolean;
  icon: string;
  equipment: {
    slot: string;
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
    prayer?: number;
    attack_speed?: number;
    two_handed?: boolean;
  };
  requirements?: Record<string, number> | null;
};

const CSV_INDEX = {
  name: 0,
  attack_speed: 1,
  attack_style: 2,
  attack_type: 3,
  attack_stab: 4,
  attack_slash: 5,
  attack_crush: 6,
  attack_magic: 7,
  attack_ranged: 8,
  melee_strength: 9,
  magic_damage_percent: 10,
  ranged_strength: 11,
  defence_stab: 12,
  defence_slash: 13,
  defence_crush: 14,
  defence_magic: 15,
  defence_ranged: 16,
  prayer: 17,
  slot: 18,
  two_handed: 19,
};

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function toNumber(val: string | undefined): number | undefined {
  if (val == null || val === "" || val === "-") return undefined;
  const cleaned = val.replace(/%$/, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : undefined;
}

function normalizeSlot(slot: string | undefined): string | undefined {
  if (!slot) return undefined;
  const firstLine = slot.split(/[\r\n]/)[0];
  const cleaned = firstLine.toLowerCase().trim();
  const aliases: Record<string, string> = {
    "two handed": "weapon",
    "2h": "weapon",
    ammo: "ammo",
    ammunition: "ammo",
    weapon: "weapon",
    shield: "shield",
    head: "head",
    helmet: "head",
    cape: "cape",
    neck: "neck",
    body: "body",
    torso: "body",
    legs: "legs",
    legwear: "legs",
    hands: "hands",
    gloves: "hands",
    feet: "feet",
    boots: "feet",
    ring: "ring",
  };
  return aliases[cleaned] ?? cleaned;
}

function normalizeName(name: string): string {
  let cleaned = name.toLowerCase().trim();
  cleaned = cleaned.replace(/\s*\((?:i|ei|or|g|t|u|unf|l|p\+?\+?)\)\s*$/i, "");
  cleaned = cleaned.replace(/\s+\d+$/i, "");
  return cleaned.trim();
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toWikiTitle(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1).toLowerCase();
}

function getTitleVariants(name: string): string[] {
  const variants: string[] = [name.trim()];

  const wikiTitle = toWikiTitle(name);
  if (!variants.includes(wikiTitle)) {
    variants.push(wikiTitle);
  }

  const lower = name.toLowerCase().trim();
  if (!variants.includes(lower)) {
    variants.push(lower);
  }

  const titleCase = name
    .trim()
    .replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  if (!variants.includes(titleCase)) {
    variants.push(titleCase);
  }

  const baseNameMatch = name.match(/^(.+?)\s*\([^)]+\)\s*$/);
  if (baseNameMatch) {
    const baseName = baseNameMatch[1].trim();
    if (!variants.includes(baseName)) {
      variants.push(baseName);
    }
    const baseWikiTitle = toWikiTitle(baseName);
    if (!variants.includes(baseWikiTitle)) {
      variants.push(baseWikiTitle);
    }
  }

  return variants;
}

async function fetchWikiSource(title: string): Promise<string | null> {
  const url = `https://oldschool.runescape.wiki/api.php?action=query&titles=${encodeURIComponent(
    title
  )}&prop=revisions&rvprop=content&rvslots=main&format=json`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": "GearSage/1.0" } });
    if (!res.ok) return null;
    const json = await res.json();
    const pages = json?.query?.pages;
    if (!pages) return null;
    const page = Object.values(pages)[0] as any;
    if (page?.missing !== undefined) return null;
    return page?.revisions?.[0]?.slots?.main?.["*"] ?? null;
  } catch {
    return null;
  }
}

function extractTemplate(source: string, templateName: string): string | null {
  const regex = new RegExp(
    `\\{\\{\\s*${templateName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`,
    "i"
  );
  const startMatch = source.match(regex);
  if (!startMatch) return null;
  const startIdx = startMatch.index! + startMatch[0].length;
  let depth = 2;
  let idx = startIdx;
  while (idx < source.length && depth > 0) {
    if (source.startsWith("{{", idx)) {
      depth++;
      idx += 2;
    } else if (source.startsWith("}}", idx)) {
      depth--;
      idx += 2;
    } else {
      idx++;
    }
  }
  return source.slice(startIdx, idx - 2);
}

function parseTemplateParams(template: string): Record<string, string> {
  const params: Record<string, string> = {};
  let depth = 0;
  let current = "";
  for (let i = 0; i < template.length; i++) {
    if (template.startsWith("{{", i) || template.startsWith("[[", i)) {
      depth++;
      current += template.slice(i, i + 2);
      i++;
    } else if (template.startsWith("}}", i) || template.startsWith("]]", i)) {
      depth--;
      current += template.slice(i, i + 2);
      i++;
    } else if (template[i] === "|" && depth === 0) {
      const eqIdx = current.indexOf("=");
      if (eqIdx !== -1) {
        const key = current.slice(0, eqIdx).trim().toLowerCase();
        const value = current.slice(eqIdx + 1).trim();
        params[key] = value;
      }
      current = "";
    } else {
      current += template[i];
    }
  }
  if (current.trim().length > 0) {
    const eqIdx = current.indexOf("=");
    if (eqIdx !== -1) {
      const key = current.slice(0, eqIdx).trim().toLowerCase();
      const value = current.slice(eqIdx + 1).trim();
      params[key] = value;
    }
  }
  return params;
}

interface WikiItemData {
  id?: number;
  members: boolean;
  tradeable: boolean;
  stats: {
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
    prayer?: number;
    attack_speed?: number;
  };
  slot?: string;
  requirements?: Record<string, number>;
}

function getVersionedParam(
  data: Record<string, string>,
  baseKey: string,
  versionSuffix: string
): string | undefined {
  return data[baseKey + versionSuffix] ?? data[baseKey];
}

function detectVersionNumber(
  itemName: string,
  bonusesData: Record<string, string>,
  itemData: Record<string, string> | null
): string {
  const variantMatch = itemName.match(/\(([^)]+)\)\s*$/i);

  if (variantMatch) {
    const variant = variantMatch[1].toLowerCase().trim();

    for (const key of Object.keys(bonusesData)) {
      const versionMatch = key.match(/^version(\d+)$/i);
      if (versionMatch) {
        const versionValue = bonusesData[key].toLowerCase().trim();
        if (versionValue === variant || versionValue.includes(variant)) {
          return versionMatch[1];
        }
      }
    }

    if (itemData) {
      for (const key of Object.keys(itemData)) {
        const versionMatch = key.match(/^(?:version|name)(\d+)$/i);
        if (versionMatch) {
          const versionValue = itemData[key].toLowerCase().trim();
          if (versionValue.includes(variant)) {
            return versionMatch[1];
          }
        }
      }
    }
  }


  const hasVersions = Object.keys(bonusesData).some((k) => /^version\d+$/i.test(k));
  if (!variantMatch && hasVersions) {
    for (const key of Object.keys(bonusesData)) {
      const versionMatch = key.match(/^version(\d+)$/i);
      if (versionMatch) {
        const versionValue = bonusesData[key].toLowerCase().trim();
        if (versionValue === "charged" || versionValue === "default" || versionValue === "normal") {
          return versionMatch[1];
        }
      }
    }
    if (itemData) {
      const baseItemName = itemName.toLowerCase().trim();
      for (const key of Object.keys(itemData)) {
        const nameMatch = key.match(/^name(\d+)$/i);
        if (nameMatch) {
          const nameValue = itemData[key].toLowerCase().replace(/\n/g, " ").trim();
          if (
            nameValue === baseItemName ||
            nameValue.replace(/\s*\([^)]*\)/g, "").trim() === baseItemName
          ) {
            return nameMatch[1];
          }
        }
      }
    }
  }

  return "";
}

function parseWikiData(source: string, itemName?: string): WikiItemData | null {
  const bonusesTemplate = extractTemplate(source, "Infobox Bonuses");
  if (!bonusesTemplate) return null;

  const bonusesData = parseTemplateParams(bonusesTemplate);

  const itemTemplate = extractTemplate(source, "Infobox Item");
  const itemData = itemTemplate ? parseTemplateParams(itemTemplate) : null;

  const versionSuffix = itemName ? detectVersionNumber(itemName, bonusesData, itemData) : "";

  const stats = {
    attack_stab: toNumber(getVersionedParam(bonusesData, "astab", versionSuffix)),
    attack_slash: toNumber(getVersionedParam(bonusesData, "aslash", versionSuffix)),
    attack_crush: toNumber(getVersionedParam(bonusesData, "acrush", versionSuffix)),
    attack_magic: toNumber(getVersionedParam(bonusesData, "amagic", versionSuffix)),
    attack_ranged: toNumber(getVersionedParam(bonusesData, "arange", versionSuffix)),
    defence_stab: toNumber(getVersionedParam(bonusesData, "dstab", versionSuffix)),
    defence_slash: toNumber(getVersionedParam(bonusesData, "dslash", versionSuffix)),
    defence_crush: toNumber(getVersionedParam(bonusesData, "dcrush", versionSuffix)),
    defence_magic: toNumber(getVersionedParam(bonusesData, "dmagic", versionSuffix)),
    defence_ranged: toNumber(getVersionedParam(bonusesData, "drange", versionSuffix)),
    melee_strength: toNumber(getVersionedParam(bonusesData, "str", versionSuffix)),
    ranged_strength: toNumber(getVersionedParam(bonusesData, "rstr", versionSuffix)),
    magic_damage: toNumber(getVersionedParam(bonusesData, "mdmg", versionSuffix)),
    prayer: toNumber(getVersionedParam(bonusesData, "prayer", versionSuffix)),
    attack_speed: toNumber(
      getVersionedParam(bonusesData, "speed", versionSuffix) ??
        getVersionedParam(bonusesData, "attack speed", versionSuffix)
    ),
  };

  const slot = normalizeSlot(getVersionedParam(bonusesData, "slot", versionSuffix));

  const requirements: Record<string, number> = {};
  const reqFields = [
    "attack",
    "strength",
    "defence",
    "ranged",
    "magic",
    "prayer",
    "hitpoints",
    "mining",
    "slayer",
    "agility",
    "firemaking",
  ];
  for (const field of reqFields) {
    const val = toNumber(getVersionedParam(bonusesData, field, versionSuffix));
    if (val != null && val > 1) {
      requirements[field] = val;
    }
  }

  let id: number | undefined;
  let members = false;
  let tradeable = false;

  if (itemData) {
    if (versionSuffix) {
      const versionedIdKey = `id${versionSuffix}`;
      const idValue = itemData[versionedIdKey];
      if (idValue) {
        const match = idValue.match(/\d+/);
        if (match) {
          id = Number(match[0]);
        }
      }
    }

    if (!id) {
      const idKeys = Object.keys(itemData)
        .filter((k) => k.startsWith("id"))
        .sort();
      for (const key of idKeys) {
        const match = itemData[key]?.match(/\d+/);
        if (match) {
          const parsed = Number(match[0]);
          if (Number.isFinite(parsed)) {
            id = parsed;
            break;
          }
        }
      }
    }

    const membersVal = getVersionedParam(itemData, "members", versionSuffix);
    const tradeableVal = getVersionedParam(itemData, "tradeable", versionSuffix);
    members = /yes/i.test(membersVal ?? "");
    tradeable = /yes/i.test(tradeableVal ?? "");

    if (Object.keys(requirements).length === 0) {
      for (const field of reqFields) {
        const val = toNumber(getVersionedParam(itemData, field, versionSuffix));
        if (val != null && val > 1) {
          requirements[field] = val;
        }
      }
    }
  }

  return {
    id,
    members,
    tradeable,
    stats,
    slot,
    requirements: Object.keys(requirements).length > 0 ? requirements : undefined,
  };
}

function statsKey(eq: ItemEntry["equipment"]): string {
  const values = [
    eq.attack_stab ?? 0,
    eq.attack_slash ?? 0,
    eq.attack_crush ?? 0,
    eq.attack_magic ?? 0,
    eq.attack_ranged ?? 0,
    eq.defence_stab ?? 0,
    eq.defence_slash ?? 0,
    eq.defence_crush ?? 0,
    eq.defence_magic ?? 0,
    eq.defence_ranged ?? 0,
    eq.melee_strength ?? 0,
    eq.ranged_strength ?? 0,
    eq.magic_damage ?? 0,
    eq.attack_speed ?? 0,
    eq.two_handed ? 1 : 0,
  ];
  return values.join("|");
}

function requirementsCount(req: ItemEntry["requirements"]): number {
  return req ? Object.keys(req).length : 0;
}

function choosePreferred(a: ItemEntry, b: ItemEntry, manualIds: Set<number>): ItemEntry {
  const aIsManual = manualIds.has(a.id);
  const bIsManual = manualIds.has(b.id);
  if (aIsManual !== bIsManual) return aIsManual ? a : b;
  if (a.tradeable !== b.tradeable) return a.tradeable ? a : b;
  if (!!a.icon !== !!b.icon) return a.icon ? a : b;
  const reqA = requirementsCount(a.requirements);
  const reqB = requirementsCount(b.requirements);
  if (reqA !== reqB) return reqA > reqB ? a : b;
  return a.id <= b.id ? a : b;
}

const SPELL_NAME_PATTERN =
  /\b(strike|bolt|blast|wave|surge|burst|blitz|barrage|rush|crumble|shadow|smoke|blood|ice|wrath|tele ?block|entangle|snare|bind|stun|vulnerability|enfeeble|confuse|weaken|curse|saradomin|guthix|zamorak|charge)\b/i;

function isSpellCandidate(name: string): boolean {
  return SPELL_NAME_PATTERN.test(name);
}

async function main() {
  const csvPath = process.argv[2];
  if (!csvPath) {
    console.error("Usage: tsx scripts/generate-items-from-csv.ts <path-to-csv>");
    process.exit(1);
  }

  const csvContent = fs.readFileSync(csvPath, "utf-8");
  const lines = csvContent.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length === 0) {
    console.log("CSV appears empty.");
    return;
  }

  const combatSlots = new Set([
    "head",
    "cape",
    "neck",
    "ammo",
    "weapon",
    "shield",
    "body",
    "legs",
    "hands",
    "feet",
    "ring",
    "2h",
  ]);

  const csvItems: { name: string; columns: string[] }[] = [];
  for (const line of lines.slice(1)) {
    const columns = parseCsvLine(line);
    const rawName = columns[CSV_INDEX.name]?.trim();
    if (!rawName || rawName.toLowerCase() === "none") continue;

    if (isSpellCandidate(rawName)) continue;

    csvItems.push({ name: rawName, columns });
  }

  console.log(`Found ${csvItems.length} items in CSV to process`);

  const manualPath = path.join(process.cwd(), "data", "wiki", "manual-items.json");
  const manualItems: ItemEntry[] = fs.existsSync(manualPath)
    ? JSON.parse(fs.readFileSync(manualPath, "utf-8"))
    : [];
  const manualIds = new Set(manualItems.map((i) => i.id));
  const manualByName = new Map<string, ItemEntry>();
  for (const item of manualItems) {
    manualByName.set(normalizeName(item.name), item);
  }
  console.log(`Loaded ${manualItems.length} manual items`);

  const mapped: ItemEntry[] = [];
  let fetched = 0;
  let skipped = 0;
  let failed = 0;
  let fromManual = 0;

  for (let i = 0; i < csvItems.length; i++) {
    const { name, columns } = csvItems[i];
    const normalizedName = normalizeName(name);

    if (manualByName.has(normalizedName)) {
      mapped.push(manualByName.get(normalizedName)!);
      fromManual++;
      continue;
    }

    if (i > 0 && i % 10 === 0) {
      console.log(`Processing ${i}/${csvItems.length}...`);
    }

    const titleVariants = getTitleVariants(name);
    let source: string | null = null;
    let usedTitle = name;
    for (const variant of titleVariants) {
      source = await fetchWikiSource(variant);
      if (source) {
        usedTitle = variant;
        break;
      }
      await sleep(50);
    }

    if (!source) {
      console.warn(`  [WARN] No Wiki source for: ${name}`);
      failed++;
      await sleep(100);
      continue;
    }

    const wikiData = parseWikiData(source, name);
    if (!wikiData) {
      console.warn(`  [WARN] No Infobox Bonuses for: ${name}`);
      failed++;
      await sleep(100);
      continue;
    }

    if (!wikiData.id) {
      console.warn(`  [WARN] No ID found for: ${name}`);
      failed++;
      await sleep(100);
      continue;
    }

    let slot = wikiData.slot;
    if (!slot) {
      const csvSlot = normalizeSlot(columns[CSV_INDEX.slot]);
      slot = csvSlot;
    }

    if (!slot || !combatSlots.has(slot)) {
      console.warn(`  [WARN] Invalid or missing slot for: ${name} (slot: ${slot})`);
      skipped++;
      await sleep(100);
      continue;
    }

    const statValues = [
      wikiData.stats.attack_stab,
      wikiData.stats.attack_slash,
      wikiData.stats.attack_crush,
      wikiData.stats.attack_magic,
      wikiData.stats.attack_ranged,
      wikiData.stats.defence_stab,
      wikiData.stats.defence_slash,
      wikiData.stats.defence_crush,
      wikiData.stats.defence_magic,
      wikiData.stats.defence_ranged,
      wikiData.stats.melee_strength,
      wikiData.stats.ranged_strength,
      wikiData.stats.magic_damage,
      wikiData.stats.prayer,
    ].map((v) => v ?? 0);
    const hasCombatValue = statValues.some((v) => v !== 0);
    if (!hasCombatValue) {
      skipped++;
      await sleep(100);
      continue;
    }

    const isTwoHanded = columns[CSV_INDEX.two_handed]?.toLowerCase() === "true" || slot === "2h";

    const iconName = usedTitle.replace(/ /g, "_");

    mapped.push({
      id: wikiData.id,
      name,
      members: wikiData.members,
      tradeable: wikiData.tradeable,
      icon: `https://oldschool.runescape.wiki/w/Special:FilePath/${encodeURIComponent(
        iconName
      )}.png`,
      equipment: {
        slot: isTwoHanded ? "weapon" : slot,
        attack_stab: wikiData.stats.attack_stab,
        attack_slash: wikiData.stats.attack_slash,
        attack_crush: wikiData.stats.attack_crush,
        attack_magic: wikiData.stats.attack_magic,
        attack_ranged: wikiData.stats.attack_ranged,
        defence_stab: wikiData.stats.defence_stab,
        defence_slash: wikiData.stats.defence_slash,
        defence_crush: wikiData.stats.defence_crush,
        defence_magic: wikiData.stats.defence_magic,
        defence_ranged: wikiData.stats.defence_ranged,
        melee_strength: wikiData.stats.melee_strength,
        ranged_strength: wikiData.stats.ranged_strength,
        magic_damage: wikiData.stats.magic_damage,
        prayer: wikiData.stats.prayer,
        attack_speed: wikiData.stats.attack_speed,
        two_handed: isTwoHanded,
      },
      requirements: wikiData.requirements ?? null,
    });
    fetched++;

    await sleep(100);
  }

  for (const item of manualItems) {
    const normalizedName = normalizeName(item.name);
    if (!mapped.some((m) => normalizeName(m.name) === normalizedName)) {
      mapped.push(item);
    }
  }

  const byId = new Map<number, ItemEntry>();
  for (const item of mapped) {
    byId.set(item.id, item);
  }
  const deduped = Array.from(byId.values());

  let duplicateRemoved = 0;
  const bySignature = new Map<string, ItemEntry>();
  for (const item of deduped) {
    const key = `${item.equipment.slot}|${normalizeName(item.name)}|${statsKey(item.equipment)}`;
    if (!bySignature.has(key)) {
      bySignature.set(key, item);
      continue;
    }
    const existing = bySignature.get(key)!;
    const preferred = choosePreferred(existing, item, manualIds);
    if (preferred !== existing) {
      bySignature.set(key, preferred);
    }
    duplicateRemoved++;
  }
  const merged = Array.from(bySignature.values()).sort((a, b) => a.id - b.id);

  const outPath = path.join(process.cwd(), "data", "wiki", "items.json");
  fs.writeFileSync(outPath, JSON.stringify(merged, null, 2), "utf-8");

  console.log(`\n=== Summary ===`);
  console.log(`Fetched from Wiki: ${fetched}`);
  console.log(`From manual-items.json: ${fromManual}`);
  console.log(`Skipped (no combat stats/invalid slot): ${skipped}`);
  console.log(`Failed (no source/ID): ${failed}`);
  console.log(`Duplicates removed: ${duplicateRemoved}`);
  console.log(`Total items written: ${merged.length}`);
  console.log(`Output: ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
