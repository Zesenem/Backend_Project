import { PrismaUserRepository } from "@/infra/repositories/prisma/PrismaUserRepository";
import { AuthenticateUseCase } from "../auth/AuthenticateUseCase";

export function makeAuthenticateUseCase() {
  const usersRepo = new PrismaUserRepository();
  return new AuthenticateUseCase(usersRepo);
}
