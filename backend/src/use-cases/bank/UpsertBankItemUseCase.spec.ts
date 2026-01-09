import { describe, it, expect, beforeEach } from "vitest";
import { UpsertBankItemUseCase } from "./UpsertBankItemUseCase";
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

describe("UpsertBankItemUseCase", () => {
  let repo: InMemoryBankRepo;
  let sut: UpsertBankItemUseCase;

  beforeEach(() => {
    repo = new InMemoryBankRepo();
    sut = new UpsertBankItemUseCase(repo);
  });

  it("adds a new bank item", async () => {
    const item = await sut.execute({ userId: "user-1", itemId: 1, quantity: 2, currentCount: 0, limit: 200 });
    expect(item?.quantity).toBe(2);
    const list = await repo.listByUser("user-1");
    expect(list).toHaveLength(1);
  });

  it("respects bank limit", async () => {
    const list = await repo.listByUser("user-1");
    for (let i = 0; i < 2; i++) {
      await repo.upsert({ userId: "user-1", itemId: i + 10, quantity: 1 });
    }
    await expect(
      sut.execute({ userId: "user-1", itemId: 99, quantity: 1, currentCount: 2, limit: 2 }),
    ).rejects.toThrow("Bank item limit reached");
  });

  it("removes when quantity is zero", async () => {
    await repo.upsert({ userId: "user-1", itemId: 5, quantity: 3 });
    const result = await sut.execute({ userId: "user-1", itemId: 5, quantity: 0, currentCount: 1, limit: 200 });
    expect(result).toBeNull();
    const list = await repo.listByUser("user-1");
    expect(list).toHaveLength(0);
  });
});
