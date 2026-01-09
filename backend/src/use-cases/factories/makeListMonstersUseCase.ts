import { PrismaMonsterRepository } from "@/infra/repositories/prisma/PrismaMonsterRepository";
import { ListMonstersUseCase } from "../monsters/ListMonstersUseCase";

export function makeListMonstersUseCase() {
  const repo = new PrismaMonsterRepository();
  return new ListMonstersUseCase(repo);
}
