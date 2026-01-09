import type { UserRepository } from "@/modules/users/UserRepository";
import { UserAlreadyExistsError } from "../errors/UserAlreadyExistsError";
import bcrypt from "bcryptjs";
import type { User } from "@/modules/users/User";

interface RegisterUseCaseRequest {
  email: string;
  password: string;
}

interface RegisterUseCaseResponse {
  user: User;
}

export class RegisterUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute({ email, password }: RegisterUseCaseRequest): Promise<RegisterUseCaseResponse> {
    const existing = await this.users.findByEmail(email);
    if (existing) {
      throw new UserAlreadyExistsError();
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await this.users.create(email, passwordHash);
    return { user };
  }
}
