import type { AttackStyle, CombatStyle, Upgrade } from "./types";

export function attackStyleOptionsFor(style: CombatStyle): AttackStyle[] {
  if (style === "RANGED") return ["ACCURATE", "RAPID", "LONGRANGE", ""];
  if (style === "MAGIC") return [""];
  return ["ACCURATE", "CONTROLLED", ""];
}

export function getTopUpgrades(upgrades: Upgrade[], budget: number | ""): Upgrade[] {
  const filtered = upgrades.filter((u) => u.gain > 0);
  const budgeted =
    budget === "" ? filtered : filtered.filter((u) => (u.cost ? u.cost <= budget : true));
  budgeted.sort((a, b) => {
    const effA = a.efficiency ?? 0;
    const effB = b.efficiency ?? 0;
    if (effA === 0 && effB === 0) return b.gain - a.gain;
    if (effA === 0) return 1;
    if (effB === 0) return -1;
    return effB - effA;
  });
  return budgeted.slice(0, 15);
}

export function getUpgradesBySlot(
  upgrades: Upgrade[],
  budget: number | "",
  perSlot: number
): Record<string, Upgrade[]> {
  const filtered = upgrades.filter((u) => u.gain > 0);
  const budgeted =
    budget === "" ? filtered : filtered.filter((u) => (u.cost ? u.cost <= budget : true));
  const grouped: Record<string, Upgrade[]> = {};
  for (const upgrade of budgeted) {
    if (!grouped[upgrade.slot]) grouped[upgrade.slot] = [];
    grouped[upgrade.slot].push(upgrade);
  }
  Object.keys(grouped).forEach((slot) => {
    grouped[slot].sort((a, b) => {
      const effA = a.efficiency ?? 0;
      const effB = b.efficiency ?? 0;
      if (effA === 0 && effB === 0) return b.gain - a.gain;
      if (effA === 0) return 1;
      if (effB === 0) return -1;
      return effB - effA;
    });
    grouped[slot] = grouped[slot].slice(0, perSlot);
  });
  return grouped;
}

export function parseBudgetInput(raw: string): number | "" | null {
  const cleaned = raw.trim();
  if (cleaned === "") return "";
  const match = cleaned.match(/^([\d,.]+)\s*([kmb])?$/i);
  if (!match) return null;
  const num = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(num)) return null;
  const suffix = match[2]?.toLowerCase();
  const multiplier = suffix === "k" ? 1_000 : suffix === "m" ? 1_000_000 : suffix === "b" ? 1_000_000_000 : 1;
  return Math.floor(num * multiplier);
}
