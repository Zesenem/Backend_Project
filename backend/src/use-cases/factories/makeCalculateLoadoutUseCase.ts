import { PrismaItemRepository } from "@/infra/repositories/prisma/PrismaItemRepository";
import { PrismaMonsterRepository } from "@/infra/repositories/prisma/PrismaMonsterRepository";
import { LoadoutOptimizer } from "@/modules/calculator/LoadoutOptimizer";
import { OsrsWikiPriceService } from "@/infra/external/OsrsWikiPriceService";
import { CalculateLoadoutUseCase } from "../calculator/CalculateLoadoutUseCase";

const priceFallback = new Map<number, number>();

export function makeCalculateLoadoutUseCase() {
  const itemRepo = new PrismaItemRepository();
  const monsterRepo = new PrismaMonsterRepository();
  const optimizer = new LoadoutOptimizer();
  const priceService = new OsrsWikiPriceService();

  return new CalculateLoadoutUseCase(itemRepo, monsterRepo, optimizer, priceService, priceFallback);
}
