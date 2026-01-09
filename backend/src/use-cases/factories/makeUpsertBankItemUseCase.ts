import { PrismaUserBankRepository } from "@/infra/repositories/prisma/PrismaUserBankRepository";
import { UpsertBankItemUseCase } from "../bank/UpsertBankItemUseCase";

export function makeUpsertBankItemUseCase() {
  const repo = new PrismaUserBankRepository();
  return new UpsertBankItemUseCase(repo);
}
