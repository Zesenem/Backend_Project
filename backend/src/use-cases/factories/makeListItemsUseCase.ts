import { PrismaItemRepository } from "@/infra/repositories/prisma/PrismaItemRepository";
import { ListItemsUseCase } from "../items/ListItemsUseCase";

export function makeListItemsUseCase() {
  const repo = new PrismaItemRepository();
  return new ListItemsUseCase(repo);
}
