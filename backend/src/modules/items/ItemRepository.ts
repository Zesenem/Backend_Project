import type { EquipmentSlot, Item } from "./Item";

export interface ItemRepository {
  getById(itemId: number): Promise<Item | null>;
  getByIds(itemIds: number[]): Promise<Item[]>;
  listAll(): Promise<Item[]>;
  searchByName(name: string, limit?: number): Promise<Item[]>;
  getBySlot(slot: EquipmentSlot | string): Promise<Item[]>;
  upsertPrices?(prices: Record<number, number>, fetchedAt: Date): Promise<void>;
}
