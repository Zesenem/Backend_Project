import type { Monster } from "./Monster";

export interface MonsterRepository {
  getById(monsterId: number): Promise<Monster | null>;
  listAll(): Promise<Monster[]>;
  searchByName(name: string, limit?: number): Promise<Monster[]>;
}
