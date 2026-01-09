import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import fastify from "fastify";
import { calculatorRoutes } from "./routes";
import { makeCalculateLoadoutUseCase } from "@/use-cases/factories/makeCalculateLoadoutUseCase";

vi.mock("@/use-cases/factories/makeCalculateLoadoutUseCase");

describe("calculatorRoutes", () => {
  const calcUseCase = { execute: vi.fn() };

  beforeEach(() => {
    calcUseCase.execute.mockReset();
    (makeCalculateLoadoutUseCase as unknown as Mock).mockReturnValue(calcUseCase);
  });

  const baseStats = { attack: 99, strength: 99, defence: 99, ranged: 99, magic: 99, prayer: 99 };
  const mockResult = {
    monsterId: 1,
    combatStyle: "SLASH",
    loadout: [],
    upgrades: [],
    metrics: { hitChance: 0.8, maxHit: 50, dps: 10 },
    score: 10,
  };
  const getFirstCall = () => {
    const firstCall = calcUseCase.execute.mock.calls[0];
    expect(firstCall).toBeDefined();
    return firstCall![0];
  };

  it("registers routes without error", async () => {
    const app = fastify();
    await app.register(calculatorRoutes);
    await app.ready();
  });

  it("returns 400 when bank is missing and no userId", async () => {
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
      },
    });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ message: "Bank is required for calculation" });
  });

  it("calculates loadout with inline bank", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
      },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toHaveProperty("result");
    expect(calcUseCase.execute).toHaveBeenCalled();
  });

  it("passes attack style to use case", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "RANGED",
        attackStyle: "RAPID",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
      },
    });
    expect(res.statusCode).toBe(200);
    const call = getFirstCall();
    expect(call.input.attackStyle).toBe("RAPID");
  });

  it("passes modifiers to use case", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
        modifiers: {
          accuracyMultiplier: 1.1,
          meleeStrengthMultiplier: 1.15,
        },
      },
    });
    expect(res.statusCode).toBe(200);
    const call = getFirstCall();
    expect(call.input.modifiers).toEqual({
      accuracyMultiplier: 1.1,
      meleeStrengthMultiplier: 1.15,
    });
  });

  it("passes ranged and magic modifiers to use case", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "RANGED",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
        modifiers: {
          rangedStrengthMultiplier: 1.2,
          magicDamageMultiplier: 1.1,
        },
      },
    });
    expect(res.statusCode).toBe(200);
    const call = getFirstCall();
    expect(call.input.modifiers).toEqual({
      rangedStrengthMultiplier: 1.2,
      magicDamageMultiplier: 1.1,
    });
  });

  it("passes context to use case", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    const res = await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
        context: {
          onSlayerTask: true,
          targetIsUndead: true,
        },
      },
    });
    expect(res.statusCode).toBe(200);
    const call = getFirstCall();
    expect(call.input.context).toEqual({
      onSlayerTask: true,
      targetIsUndead: true,
    });
  });

  it("filters out zero-quantity items from inline bank", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [
          { itemId: 100, quantity: 1 },
          { itemId: 101, quantity: 0 },
        ],
      },
    });
    const call = getFirstCall();
    expect(call.input.bank).toEqual([{ itemId: 100, quantity: 1 }]);
  });

  it("supports all combat styles", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);

    for (const style of ["STAB", "SLASH", "CRUSH", "RANGED", "MAGIC"]) {
      const res = await app.inject({
        method: "POST",
        url: "/calculator/loadout",
        payload: {
          monsterId: 1,
          combatStyle: style,
          stats: baseStats,
          bank: [{ itemId: 100, quantity: 1 }],
        },
      });
      expect(res.statusCode).toBe(200);
    }
  });

  it("omits modifiers when empty", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
        modifiers: {},
      },
    });
    const call = getFirstCall();
    expect(call.input.modifiers).toBeUndefined();
  });

  it("omits context when empty", async () => {
    calcUseCase.execute.mockResolvedValue(mockResult);
    const app = fastify();
    await app.register(calculatorRoutes);
    await app.inject({
      method: "POST",
      url: "/calculator/loadout",
      payload: {
        monsterId: 1,
        combatStyle: "SLASH",
        stats: baseStats,
        bank: [{ itemId: 100, quantity: 1 }],
        context: {},
      },
    });
    const call = getFirstCall();
    expect(call.input.context).toBeUndefined();
  });
});
