import type { UserBankRepository } from "@/modules/bank/UserBankRepository";
import type { UserBankItem } from "@/modules/bank/UserBankItem";

export class ListBankUseCase {
  constructor(private readonly bankRepo: UserBankRepository) {}

  async execute(userId: string): Promise<{ bank: UserBankItem[] }> {
    const bank = await this.bankRepo.listByUser(userId);
    return { bank };
  }
}
