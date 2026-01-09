import type { UserRepository } from "@/modules/users/UserRepository";
import type { User } from "@/modules/users/User";
import { UserNotFoundError } from "@/use-cases/errors/UserNotFoundError";

interface GetUserProfileRequest {
  userId: string;
}

interface GetUserProfileResponse {
  user: User;
}

export class GetUserProfileUseCase {
  constructor(private readonly users: UserRepository) {}

  async execute({ userId }: GetUserProfileRequest): Promise<GetUserProfileResponse> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new UserNotFoundError();
    }

    return { user };
  }
}
