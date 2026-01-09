import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { listItems, getItem } from "./list";
import { makeListItemsUseCase } from "@/use-cases/factories/makeListItemsUseCase";
import { makeGetItemUseCase } from "@/use-cases/factories/makeGetItemUseCase";

vi.mock("@/use-cases/factories/makeListItemsUseCase");
vi.mock("@/use-cases/factories/makeGetItemUseCase");

describe("items controllers", () => {
  const listUseCase = { listAll: vi.fn(), searchByName: vi.fn(), bySlot: vi.fn() };
  const getUseCase = { execute: vi.fn() };

  beforeEach(() => {
    listUseCase.listAll.mockReset();
    listUseCase.searchByName.mockReset();
    listUseCase.bySlot.mockReset();
    getUseCase.execute.mockReset();
    (makeListItemsUseCase as unknown as Mock).mockReturnValue(listUseCase);
    (makeGetItemUseCase as unknown as Mock).mockReturnValue(getUseCase);
  });

  it("lists items by slot", async () => {
    listUseCase.bySlot.mockResolvedValue([{ id: 1, name: "Item", slot: "head" }]);
    const request: any = { query: { slot: "head" } };
    const result = await listItems(request);
    expect(result.items).toHaveLength(1);
    expect(listUseCase.bySlot).toHaveBeenCalledWith("head");
  });

  it("searches items by name", async () => {
    listUseCase.searchByName.mockResolvedValue([{ id: 2, name: "Item2", slot: "weapon" }]);
    const request: any = { query: { q: "Item", limit: 10 } };
    const result = await listItems(request);
    expect(result.items[0]?.id).toBe(2);
  });

  it("gets item by id", async () => {
    getUseCase.execute.mockResolvedValue({ id: 3, name: "Item3", slot: "body" });
    const request: any = { params: { itemId: 3 } };
    const reply: any = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    const result = await getItem(request, reply);
    expect(result.item.id).toBe(3);
  });
});
