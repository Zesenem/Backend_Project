import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { bankRoutes } from "./routes";
import fastify from "fastify";
import { ensureSameUser } from "@/http/middlewares/ensureSameUser";
import { makeListBankUseCase } from "@/use-cases/factories/makeListBankUseCase";
import { makeUpsertBankItemUseCase } from "@/use-cases/factories/makeUpsertBankItemUseCase";
import { makeDeleteBankItemUseCase } from "@/use-cases/factories/makeDeleteBankItemUseCase";
import { makeReplaceBankUseCase } from "@/use-cases/factories/makeReplaceBankUseCase";

vi.mock("@/use-cases/factories/makeListBankUseCase");
vi.mock("@/use-cases/factories/makeUpsertBankItemUseCase");
vi.mock("@/use-cases/factories/makeDeleteBankItemUseCase");
vi.mock("@/use-cases/factories/makeReplaceBankUseCase");
vi.mock("@/http/middlewares/ensureSameUser", () => ({
  ensureSameUser: vi.fn((_req: any, _res: any, done: any) => done?.()),
}));

describe("bankRoutes", () => {
  const listUseCase = { execute: vi.fn() };
  const upsertUseCase = { execute: vi.fn() };
  const deleteUseCase = { execute: vi.fn() };
  const replaceUseCase = { execute: vi.fn() };

  beforeEach(() => {
    listUseCase.execute.mockReset();
    upsertUseCase.execute.mockReset();
    deleteUseCase.execute.mockReset();
    replaceUseCase.execute.mockReset();
    (makeListBankUseCase as unknown as Mock).mockReturnValue(listUseCase);
    (makeUpsertBankItemUseCase as unknown as Mock).mockReturnValue(upsertUseCase);
    (makeDeleteBankItemUseCase as unknown as Mock).mockReturnValue(deleteUseCase);
    (makeReplaceBankUseCase as unknown as Mock).mockReturnValue(replaceUseCase);
  });

  it("registers routes without error", async () => {
    const app = fastify();
    await app.register(bankRoutes);
    await app.ready();
  });

  describe("GET /users/:userId/bank", () => {
    it("lists bank items", async () => {
      listUseCase.execute.mockResolvedValue({
        bank: [{ itemId: 1, quantity: 5 }],
      });
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({ method: "GET", url: "/users/u1/bank" });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ bank: [{ itemId: 1, quantity: 5 }] });
    });
  });

  describe("PUT /users/:userId/bank (replace)", () => {
    it("replaces entire bank", async () => {
      replaceUseCase.execute.mockResolvedValue({ count: 2 });
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/u1/bank",
        payload: {
          bank: [
            { itemId: 1, quantity: 10 },
            { itemId: 2, quantity: 20 },
          ],
        },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ count: 2 });
    });

    it("returns 400 when replace fails", async () => {
      replaceUseCase.execute.mockRejectedValue(new Error("Bank limit exceeded"));
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/u1/bank",
        payload: { bank: [{ itemId: 1, quantity: 10 }] },
      });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toEqual({ message: "Bank limit exceeded" });
    });
  });

  describe("PUT /users/:userId/bank/:itemId (upsert)", () => {
    it("upserts a bank item", async () => {
      listUseCase.execute.mockResolvedValue({ bank: [] });
      upsertUseCase.execute.mockResolvedValue({ itemId: 5, quantity: 100 });
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/upsert1/bank/5",
        payload: { quantity: 100 },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toEqual({ bankItem: { itemId: 5, quantity: 100 } });
    });

    it("deletes item when quantity is 0", async () => {
      listUseCase.execute.mockResolvedValue({ bank: [{ itemId: 5, quantity: 10 }] });
      deleteUseCase.execute.mockResolvedValue(undefined);
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/upsert2/bank/5",
        payload: { quantity: 0 },
      });
      expect(res.statusCode).toBe(204);
    });

    it("returns 400 when bank limit reached for new item", async () => {
      const fullBank = Array.from({ length: 960 }, (_, i) => ({
        itemId: i + 1,
        quantity: 1,
      }));
      listUseCase.execute.mockResolvedValue({ bank: fullBank });
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/upsert3/bank/9999",
        payload: { quantity: 5 },
      });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toEqual({ message: "Bank item limit reached" });
    });

    it("allows updating existing item when bank is full", async () => {
      const fullBank = Array.from({ length: 960 }, (_, i) => ({
        itemId: i + 1,
        quantity: 1,
      }));
      listUseCase.execute.mockResolvedValue({ bank: fullBank });
      upsertUseCase.execute.mockResolvedValue({ itemId: 500, quantity: 50 });
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "PUT",
        url: "/users/upsert4/bank/500",
        payload: { quantity: 50 },
      });
      expect(res.statusCode).toBe(200);
    });

    it("returns 429 when throttled", async () => {
      listUseCase.execute.mockResolvedValue({ bank: [] });
      upsertUseCase.execute.mockResolvedValue({ itemId: 5, quantity: 10 });
      const app = fastify();
      await app.register(bankRoutes);
      await app.inject({
        method: "PUT",
        url: "/users/throttle1/bank/5",
        payload: { quantity: 10 },
      });
      const res = await app.inject({
        method: "PUT",
        url: "/users/throttle1/bank/5",
        payload: { quantity: 20 },
      });
      expect(res.statusCode).toBe(429);
      expect(res.json()).toEqual({ message: "Too many bank updates, slow down" });
    });
  });

  describe("DELETE /users/:userId/bank/:itemId", () => {
    it("deletes a bank item", async () => {
      deleteUseCase.execute.mockResolvedValue(undefined);
      const app = fastify();
      await app.register(bankRoutes);
      const res = await app.inject({
        method: "DELETE",
        url: "/users/delete1/bank/5",
      });
      expect(res.statusCode).toBe(204);
    });

    it("returns 429 when throttled", async () => {
      deleteUseCase.execute.mockResolvedValue(undefined);
      const app = fastify();
      await app.register(bankRoutes);
      await app.inject({
        method: "DELETE",
        url: "/users/throttle2/bank/5",
      });
      const res = await app.inject({
        method: "DELETE",
        url: "/users/throttle2/bank/6",
      });
      expect(res.statusCode).toBe(429);
    });
  });
});
