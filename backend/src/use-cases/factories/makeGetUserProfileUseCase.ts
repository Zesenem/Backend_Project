import { PrismaUserRepository } from "@/infra/repositories/prisma/PrismaUserRepository";
import { GetUserProfileUseCase } from "../users/GetUserProfileUseCase";

export function makeGetUserProfileUseCase() {
  const usersRepo = new PrismaUserRepository();
  return new GetUserProfileUseCase(usersRepo);
}
