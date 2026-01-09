import { LoadoutOptimizer } from "@/modules/calculator/LoadoutOptimizer";
import type { CalculateLoadoutInput } from "@/modules/calculator/dto/CalculateLoadoutInput";
import type { CalculateLoadoutResult } from "@/modules/calculator/dto/CalculateLoadoutResult";
import { getManualPrices } from "@/modules/pricing/manualPrices";
import type { ItemRepository } from "@/modules/items/ItemRepository";
import type { MonsterRepository } from "@/modules/monsters/MonsterRepository";
import type { PriceService } from "@/modules/pricing/PriceService";
import { applyManualPrices, applySuffixPrices } from "@/modules/pricing/priceResolution";

interface CalculateRequest {
  input: CalculateLoadoutInput;
}

export class CalculateLoadoutUseCase {
  constructor(
    private readonly itemRepo: ItemRepository,
    private readonly monsterRepo: MonsterRepository,
    private readonly optimizer: LoadoutOptimizer,
    private readonly priceService: PriceService,
    private readonly priceFallback: Map<number, number>,
  ) {}

  async execute({ input }: CalculateRequest): Promise<CalculateLoadoutResult> {
    const monster = await this.monsterRepo.getById(input.monsterId);
    if (!monster) {
      throw new Error("Monster not found");
    }
    const items = await this.itemRepo.listAll();
    const now = Date.now();
    const staleCutoff = now - 24 * 60 * 60 * 1000;
    const prices: Record<number, number> = {};
    const missing: number[] = [];
    const derivedToPersist: Record<number, number> = {};
    const manualPrices = getManualPrices();

    const setPrice = (id: number, price: number, derived = false) => {
      prices[id] = price;
      this.priceFallback.set(id, price);
      if (derived) derivedToPersist[id] = price;
    };

    const manualItemIds = applyManualPrices(items, manualPrices, (id, price) =>
      setPrice(id, price, true)
    );

    for (const item of items) {
      if (manualItemIds.has(item.id)) continue;
      if (
        item.price != null &&
        item.priceUpdatedAt &&
        new Date(item.priceUpdatedAt).getTime() >= staleCutoff
      ) {
        setPrice(item.id, item.price);
      } else if (item.tradeable) {
        missing.push(item.id);
      }
    }

    if (missing.length > 0) {
      try {
        const fetched = await this.priceService.getPrices(missing);
        const fetchTime = new Date();
        if (this.itemRepo.upsertPrices) {
          await this.itemRepo.upsertPrices(fetched, fetchTime);
        }
        for (const [k, v] of Object.entries(fetched)) {
          setPrice(Number(k), v);
        }
      } catch {
        for (const id of missing) {
          const cached = this.priceFallback.get(id);
          if (cached != null) setPrice(id, cached);
        }
      }
    }

    applySuffixPrices(
      items,
      (id) => prices[id],
      (id, price) => setPrice(id, price, true)
    );

    if (this.itemRepo.upsertPrices && Object.keys(derivedToPersist).length > 0) {
      await this.itemRepo.upsertPrices(derivedToPersist, new Date());
    }

    return this.optimizer.optimize({
      input,
      items,
      monster,
      prices,
    });
  }
}
