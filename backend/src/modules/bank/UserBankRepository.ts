import type { UpsertBankItemInput, UserBankItem } from "./UserBankItem";

export interface UserBankRepository {
  listByUser(userId: string): Promise<UserBankItem[]>;
  upsert(input: UpsertBankItemInput): Promise<UserBankItem>;
  remove(userId: string, itemId: number): Promise<void>;
  replaceAll(userId: string, entries: { itemId: number; quantity: number }[]): Promise<void>;
}
