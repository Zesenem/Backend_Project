import type { UserBankRepository } from "@/modules/bank/UserBankRepository";
import type { UserBankItem } from "@/modules/bank/UserBankItem";

interface UpsertBankItemRequest {
  userId: string;
  itemId: number;
  quantity: number;
  currentCount: number;
  limit?: number;
}

export class UpsertBankItemUseCase {
  constructor(private readonly bankRepo: UserBankRepository) {}

  async execute({ userId, itemId, quantity, currentCount, limit = 960 }: UpsertBankItemRequest): Promise<UserBankItem | null> {
    if (quantity === 0) {
      await this.bankRepo.remove(userId, itemId);
      return null;
    }

    const exists = (await this.bankRepo.listByUser(userId)).find((b) => b.itemId === itemId);
    if (!exists && currentCount >= limit) {
      throw new Error("Bank item limit reached");
    }

    return this.bankRepo.upsert({ userId, itemId, quantity });
  }
}
