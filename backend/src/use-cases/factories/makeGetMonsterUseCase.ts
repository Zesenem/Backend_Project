import { PrismaMonsterRepository } from "@/infra/repositories/prisma/PrismaMonsterRepository";
import { GetMonsterUseCase } from "../monsters/GetMonsterUseCase";

export function makeGetMonsterUseCase() {
  const repo = new PrismaMonsterRepository();
  return new GetMonsterUseCase(repo);
}
