import fs from "fs";
import path from "path";

let cached: Map<number, number> | null = null;

type ManualPrice = {
  id: number;
  price: number;
  note?: string;
};

export function getManualPrices(): Map<number, number> {
  if (cached) return cached;

  const manualPath = path.join(process.cwd(), "data", "wiki", "manual-prices.json");
  if (!fs.existsSync(manualPath)) {
    cached = new Map();
    return cached;
  }

  const raw = fs.readFileSync(manualPath, "utf-8");
  const entries = JSON.parse(raw) as ManualPrice[];
  const map = new Map<number, number>();
  for (const entry of entries) {
    if (!entry) continue;
    const id = Number(entry.id);
    const price = Number(entry.price);
    if (!Number.isFinite(id) || !Number.isFinite(price)) continue;
    map.set(id, price);
  }

  cached = map;
  return cached;
}
