import type { ItemRepository } from "@/modules/items/ItemRepository";
import type { Item } from "@/modules/items/Item";

export class ListItemsUseCase {
  constructor(private readonly itemRepo: ItemRepository) {}

  async listAll(): Promise<Item[]> {
    return this.itemRepo.listAll();
  }

  async searchByName(q: string, limit: number): Promise<Item[]> {
    return this.itemRepo.searchByName(q, limit);
  }

  async bySlot(slot: string): Promise<Item[]> {
    return this.itemRepo.getBySlot(slot);
  }
}
