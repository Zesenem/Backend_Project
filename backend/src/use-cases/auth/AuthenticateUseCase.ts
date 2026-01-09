import type { UserRepository } from "@/modules/users/UserRepository";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";
import bcrypt from "bcryptjs";
import type { User } from "@/modules/users/User";

interface AuthenticateUseCaseRequest {
  email: string;
  password: string;
}

interface AuthenticateUseCaseResponse {
  user: User;
}

export class AuthenticateUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute({ email, password }: AuthenticateUseCaseRequest): Promise<AuthenticateUseCaseResponse> {
    const user = await this.users.findByEmail(email);
    if (!user) {
      throw new InvalidCredentialsError();
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      throw new InvalidCredentialsError();
    }
    return { user };
  }
}
