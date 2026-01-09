import type { Item } from "@/modules/items/Item";

const SUFFIX_PRICE_REGEX = /\s*\((i|ei|or)\)$/i;

type PriceResolutionItem = Pick<Item, "id" | "name">;

export function applyManualPrices(
  items: PriceResolutionItem[],
  manualPrices: Map<number, number>,
  setPriceForId: (id: number, price: number) => void
): Set<number> {
  const applied = new Set<number>();
  for (const item of items) {
    const manualPrice = manualPrices.get(item.id);
    if (manualPrice == null) continue;
    setPriceForId(item.id, manualPrice);
    applied.add(item.id);
  }
  return applied;
}

export function applySuffixPrices(
  items: PriceResolutionItem[],
  getPriceById: (id: number) => number | undefined,
  setPriceForId: (id: number, price: number) => void
) {
  const priceByName = new Map<string, number>();
  for (const item of items) {
    const price = getPriceById(item.id);
    if (price != null) priceByName.set(item.name.toLowerCase(), price);
  }

  for (const item of items) {
    if (getPriceById(item.id) != null) continue;
    if (!SUFFIX_PRICE_REGEX.test(item.name)) continue;
    const baseName = item.name.replace(SUFFIX_PRICE_REGEX, "").toLowerCase();
    const basePrice = priceByName.get(baseName);
    if (basePrice != null) {
      setPriceForId(item.id, basePrice);
    }
  }
}
