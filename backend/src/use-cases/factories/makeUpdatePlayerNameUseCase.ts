import { PrismaUserRepository } from "@/infra/repositories/prisma/PrismaUserRepository";
import { UpdatePlayerNameUseCase } from "../users/UpdatePlayerNameUseCase";

export function makeUpdatePlayerNameUseCase() {
  const usersRepo = new PrismaUserRepository();
  return new UpdatePlayerNameUseCase(usersRepo);
}
