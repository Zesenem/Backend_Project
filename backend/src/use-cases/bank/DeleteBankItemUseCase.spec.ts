import { describe, it, expect, beforeEach } from "vitest";
import { DeleteBankItemUseCase } from "./DeleteBankItemUseCase";
import type { UserBankRepository } from "@/modules/bank/UserBankRepository";
import type { UserBankItem } from "@/modules/bank/UserBankItem";

class InMemoryBankRepo implements UserBankRepository {
  items: UserBankItem[] = [];
  async listByUser(userId: string): Promise<UserBankItem[]> {
    return this.items.filter((i) => i.userId === userId);
  }
  async upsert(params: { userId: string; itemId: number; quantity: number }): Promise<UserBankItem> {
    const existing = this.items.find((i) => i.userId === params.userId && i.itemId === params.itemId);
    if (existing) {
      existing.quantity = params.quantity;
      return existing;
    }
    const item: UserBankItem = {
      userId: params.userId,
      itemId: params.itemId,
      quantity: params.quantity,
      item: {
        id: params.itemId,
        name: `Item ${params.itemId}`,
        slot: "head",
        isMembers: false,
        tradeable: true,
        stats: {},
        requirements: null,
      },
    };
    this.items.push(item);
    return item;
  }
  async remove(userId: string, itemId: number): Promise<void> {
    this.items = this.items.filter((i) => !(i.userId === userId && i.itemId === itemId));
  }
  async replaceAll(userId: string, entries: { itemId: number; quantity: number }[]): Promise<void> {
    this.items = this.items.filter((i) => i.userId !== userId);
    for (const entry of entries) {
      this.items.push({ userId, itemId: entry.itemId, quantity: entry.quantity });
    }
  }
}

describe("DeleteBankItemUseCase", () => {
  let repo: InMemoryBankRepo;
  let sut: DeleteBankItemUseCase;

  beforeEach(() => {
    repo = new InMemoryBankRepo();
    sut = new DeleteBankItemUseCase(repo);
  });

  it("removes an item from the bank", async () => {
    await repo.upsert({ userId: "u1", itemId: 1, quantity: 2 });
    await sut.execute("u1", 1);
    const list = await repo.listByUser("u1");
    expect(list).toHaveLength(0);
  });
});
