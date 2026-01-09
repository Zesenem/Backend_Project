import { env } from "@/config/env";
import type { PriceService } from "@/modules/pricing/PriceService";

const BASE_URL = "https://prices.runescape.wiki/api/v1/osrs";
const CACHE_TTL_MS = 5 * 60_000;
const USER_AGENT =
  env.OSRS_WIKI_USER_AGENT ||
  "GearSage/0.1 (https://github.com/Zesenem; contact: ZesenemProductions@hotmail.com)";

interface CacheEntry {
  price: number;
  expiresAt: number;
}

export class OsrsWikiPriceService implements PriceService {
  private cache: Map<number, CacheEntry> = new Map();

  async getPrices(itemIds: number[]): Promise<Record<number, number>> {
    const now = Date.now();
    const result: Record<number, number> = {};
    const missing: number[] = [];

    for (const id of itemIds) {
      const cached = this.cache.get(id);
      if (cached && cached.expiresAt > now) {
        result[id] = cached.price;
      } else {
        missing.push(id);
      }
    }

    if (missing.length === 0) return result;

    const chunks = chunkIds(missing, 100);
    for (const chunk of chunks) {
      try {
        const idsParam = chunk.join(",");
        const response = await fetch(`${BASE_URL}/latest?id=${idsParam}`, {
          headers: {
            "User-Agent": USER_AGENT,
          },
        });
        if (!response.ok) {
          continue;
        }
        const data = (await response.json()) as {
          data?: Record<string, { high?: number; low?: number }>;
        };

        if (data?.data) {
          for (const [idStr, prices] of Object.entries(data.data)) {
            const id = Number(idStr);
            const price = prices.high ?? prices.low;
            if (price) {
              this.cache.set(id, { price, expiresAt: now + CACHE_TTL_MS });
              result[id] = price;
            }
          }
        }
      } catch {
        continue;
      }
    }

    return result;
  }
}

function chunkIds(ids: number[], size: number): number[][] {
  const chunks: number[][] = [];
  for (let i = 0; i < ids.length; i += size) {
    chunks.push(ids.slice(i, i + size));
  }
  return chunks;
}
