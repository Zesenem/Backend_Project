import type { MonsterRepository } from "@/modules/monsters/MonsterRepository";
import type { Monster } from "@/modules/monsters/Monster";

export class ListMonstersUseCase {
  constructor(private readonly monsterRepo: MonsterRepository) {}

  async listAll(): Promise<Monster[]> {
    return this.monsterRepo.listAll();
  }

  async searchByName(q: string, limit: number): Promise<Monster[]> {
    return this.monsterRepo.searchByName(q, limit);
  }
}
