import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { listMonsters, getMonster } from "./list";
import { makeListMonstersUseCase } from "@/use-cases/factories/makeListMonstersUseCase";
import { makeGetMonsterUseCase } from "@/use-cases/factories/makeGetMonsterUseCase";

vi.mock("@/use-cases/factories/makeListMonstersUseCase");
vi.mock("@/use-cases/factories/makeGetMonsterUseCase");

describe("monsters controllers", () => {
  const listUseCase = { listAll: vi.fn(), searchByName: vi.fn() };
  const getUseCase = { execute: vi.fn() };

  beforeEach(() => {
    listUseCase.listAll.mockReset();
    listUseCase.searchByName.mockReset();
    getUseCase.execute.mockReset();
    (makeListMonstersUseCase as unknown as Mock).mockReturnValue(listUseCase);
    (makeGetMonsterUseCase as unknown as Mock).mockReturnValue(getUseCase);
  });

  it("lists all monsters", async () => {
    listUseCase.listAll.mockResolvedValue([
      { id: 1, name: "Goblin", combatLvl: 2, stats: { hitpoints: 5, defence: 1, magic: 1, ranged: 1, magic_def: 1, ranged_def: 1 } },
    ]);
    const request: any = { query: {} };
    const result = await listMonsters(request);
    expect(result.monsters).toHaveLength(1);
  });

  it("searches monsters", async () => {
    listUseCase.searchByName.mockResolvedValue([
      { id: 2, name: "Imp", combatLvl: 3, stats: { hitpoints: 7, defence: 1, magic: 1, ranged: 1, magic_def: 1, ranged_def: 1 } },
    ]);
    const request: any = { query: { q: "Imp", limit: 5 } };
    const result = await listMonsters(request);
    expect(result.monsters[0]?.name).toBe("Imp");
  });

  it("gets monster by id", async () => {
    getUseCase.execute.mockResolvedValue({
      id: 3,
      name: "Dragon",
      combatLvl: 100,
      stats: { hitpoints: 250, defence: 100, magic: 120, ranged: 120, magic_def: 150, ranged_def: 120 },
    });
    const request: any = { params: { monsterId: 3 } };
    const reply: any = { status: vi.fn().mockReturnThis(), send: vi.fn() };
    const result = await getMonster(request, reply);
    expect(result.monster.id).toBe(3);
  });
});
