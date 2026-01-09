import type { Item } from "../items/Item";

export interface UserBankItem {
  id?: number;
  userId: string;
  itemId: number;
  quantity: number;
  item?: Item;
}

export interface UpsertBankItemInput {
  userId: string;
  itemId: number;
  quantity: number;
}
