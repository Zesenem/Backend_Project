import type { MonsterRepository } from "@/modules/monsters/MonsterRepository";
import type { Monster } from "@/modules/monsters/Monster";

export class GetMonsterUseCase {
  constructor(private readonly monsterRepo: MonsterRepository) {}

  async execute(id: number): Promise<Monster | null> {
    return this.monsterRepo.getById(id);
  }
}
