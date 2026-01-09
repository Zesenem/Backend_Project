import { prisma } from "@/infra/db/prismaClient";
import { env } from "@/config/env";
import { getManualPrices } from "./manualPrices";
import { applyManualPrices, applySuffixPrices } from "./priceResolution";
import fs from "fs";
import path from "path";

const BASE_URL = "https://prices.runescape.wiki/api/v1/osrs";
const USER_AGENT =
  env.OSRS_WIKI_USER_AGENT ||
  "GearSage/0.1 (https://github.com/Zesenem; contact: ZesenemProductions@hotmail.com)";

type RefreshResult = {
  updated: number;
  totalPrices: number;
  tradeableCount: number;
};

type CompositeItem = {
  id: number;
  name: string;
  components: { id: number; name: string }[];
  fixedPrice?: number;
  note?: string;
};

function getCompositeItems(): CompositeItem[] {
  const compositePath = path.join(process.cwd(), "data", "wiki", "composite-items.json");
  if (!fs.existsSync(compositePath)) return [];
  try {
    const raw = fs.readFileSync(compositePath, "utf-8");
    return JSON.parse(raw) as CompositeItem[];
  } catch {
    return [];
  }
}

async function fetchAllPrices(): Promise<Record<number, number>> {
  const res = await fetch(`${BASE_URL}/latest`, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`Price bulk fetch failed: ${res.status} ${await res.text()}`);
  }
  const data = (await res.json()) as { data?: Record<string, { high?: number; low?: number }> };
  if (!data?.data) {
    throw new Error("Price bulk fetch returned empty data");
  }
  const out: Record<number, number> = {};
  for (const [idStr, prices] of Object.entries(data.data)) {
    const id = Number(idStr);
    const price = prices.high ?? prices.low;
    if (price) out[id] = price;
  }
  return out;
}

export async function refreshPrices(): Promise<RefreshResult> {
  const items = await prisma.item.findMany({
    select: { id: true, name: true, tradeable: true },
  });
  const tradeableCount = items.filter((i) => i.tradeable).length;
  const allPrices = await fetchAllPrices();
  const manualPrices = getManualPrices();
  const compositeItems = getCompositeItems();
  const priceById = new Map<number, number>();


  for (const item of items) {
    const apiPrice = allPrices[item.id];
    if (apiPrice) priceById.set(item.id, apiPrice);
  }

  for (const composite of compositeItems) {
    if (composite.fixedPrice !== undefined) {
      priceById.set(composite.id, composite.fixedPrice);
      continue;
    }

    if (composite.components.length > 0) {
      let totalPrice = 0;
      let allComponentsHavePrices = true;

      for (const component of composite.components) {
        const componentPrice = priceById.get(component.id) ?? allPrices[component.id];
        if (componentPrice != null) {
          totalPrice += componentPrice;
        } else {
          allComponentsHavePrices = false;
          break;
        }
      }

      if (allComponentsHavePrices && totalPrice > 0) {
        priceById.set(composite.id, totalPrice);
      }
    }
  }

  applyManualPrices(items, manualPrices, (id, price) => priceById.set(id, price));

  applySuffixPrices(
    items,
    (id) => priceById.get(id),
    (id, price) => priceById.set(id, price)
  );

  const now = new Date();
  let updated = 0;
  for (const [id, price] of priceById.entries()) {
    await prisma.item
      .update({
        where: { id },
        data: { price, priceUpdatedAt: now },
      })
      .then(() => {
        updated++;
      })
      .catch(() => {});
  }

  return {
    updated,
    totalPrices: Object.keys(allPrices).length,
    tradeableCount,
  };
}

export function schedulePriceRefresh(intervalMs: number) {
  let running = false;
  const run = async () => {
    if (running) return;
    running = true;
    try {
      await refreshPrices();
    } catch {
    } finally {
      running = false;
    }
  };

  void run();
  return setInterval(run, intervalMs);
}
