import { PrismaUserRepository } from "@/infra/repositories/prisma/PrismaUserRepository";
import { RegisterUseCase } from "../auth/RegisterUseCase";

export function makeRegisterUseCase() {
  const usersRepo = new PrismaUserRepository();
  return new RegisterUseCase(usersRepo);
}
