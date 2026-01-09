import type { ItemRepository } from "@/modules/items/ItemRepository";
import type { Item } from "@/modules/items/Item";

export class GetItemUseCase {
  constructor(private readonly itemRepo: ItemRepository) {}

  async execute(id: number): Promise<Item | null> {
    return this.itemRepo.getById(id);
  }
}
