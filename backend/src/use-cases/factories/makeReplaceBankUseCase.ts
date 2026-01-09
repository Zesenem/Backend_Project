import { PrismaUserBankRepository } from "@/infra/repositories/prisma/PrismaUserBankRepository";
import { ReplaceBankUseCase } from "../bank/ReplaceBankUseCase";

export function makeReplaceBankUseCase() {
  const repo = new PrismaUserBankRepository();
  return new ReplaceBankUseCase(repo);
}
