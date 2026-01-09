import type { UserRepository } from "@/modules/users/UserRepository";
import type { User } from "@/modules/users/User";
import { UserNotFoundError } from "@/use-cases/errors/UserNotFoundError";

type UserProfileRepository = UserRepository & Required<Pick<UserRepository, "updatePlayerName">>;

interface UpdatePlayerNameRequest {
  userId: string;
  playerName: string | null;
}

interface UpdatePlayerNameResponse {
  user: User;
}

export class UpdatePlayerNameUseCase {
  constructor(private readonly users: UserProfileRepository) {}

  async execute({ userId, playerName }: UpdatePlayerNameRequest): Promise<UpdatePlayerNameResponse> {
    const existing = await this.users.findById(userId);
    if (!existing) {
      throw new UserNotFoundError();
    }

    const user = await this.users.updatePlayerName(userId, playerName);
    return { user };
  }
}
