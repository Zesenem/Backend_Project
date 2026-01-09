import { PrismaUserBankRepository } from "@/infra/repositories/prisma/PrismaUserBankRepository";
import { ListBankUseCase } from "../bank/ListBankUseCase";

export function makeListBankUseCase() {
  const repo = new PrismaUserBankRepository();
  return new ListBankUseCase(repo);
}
