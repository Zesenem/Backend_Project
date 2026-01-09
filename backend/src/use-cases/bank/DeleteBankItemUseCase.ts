import type { UserBankRepository } from "@/modules/bank/UserBankRepository";

export class DeleteBankItemUseCase {
  constructor(private readonly bankRepo: UserBankRepository) {}

  async execute(userId: string, itemId: number): Promise<void> {
    await this.bankRepo.remove(userId, itemId);
  }
}
