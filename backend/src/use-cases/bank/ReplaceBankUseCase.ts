import type { UserBankRepository } from "@/modules/bank/UserBankRepository";

interface ReplaceBankItemInput {
  itemId: number;
  quantity: number;
}

interface ReplaceBankRequest {
  userId: string;
  bank: ReplaceBankItemInput[];
  limit?: number;
}

export class ReplaceBankUseCase {
  constructor(private readonly bankRepo: UserBankRepository) {}

  async execute({ userId, bank, limit = 960 }: ReplaceBankRequest): Promise<{ count: number }> {
    const deduped = new Map<number, number>();
    for (const entry of bank) {
      if (entry.quantity <= 0) continue;
      const current = deduped.get(entry.itemId) ?? 0;
      deduped.set(entry.itemId, current + entry.quantity);
    }

    const entries = Array.from(deduped.entries()).map(([itemId, quantity]) => ({ itemId, quantity }));
    if (entries.length > limit) {
      throw new Error("Bank item limit reached");
    }

    await this.bankRepo.replaceAll(userId, entries);
    return { count: entries.length };
  }
}
