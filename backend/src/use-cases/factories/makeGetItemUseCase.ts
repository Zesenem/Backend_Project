import { PrismaItemRepository } from "@/infra/repositories/prisma/PrismaItemRepository";
import { GetItemUseCase } from "../items/GetItemUseCase";

export function makeGetItemUseCase() {
  const repo = new PrismaItemRepository();
  return new GetItemUseCase(repo);
}
