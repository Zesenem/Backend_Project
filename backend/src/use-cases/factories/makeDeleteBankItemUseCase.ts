import { PrismaUserBankRepository } from "@/infra/repositories/prisma/PrismaUserBankRepository";
import { DeleteBankItemUseCase } from "../bank/DeleteBankItemUseCase";

export function makeDeleteBankItemUseCase() {
  const repo = new PrismaUserBankRepository();
  return new DeleteBankItemUseCase(repo);
}
