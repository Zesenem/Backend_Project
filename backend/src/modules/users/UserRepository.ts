import type { User } from "./User";

export interface UserRepository {
  create(email: string, passwordHash: string): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  updatePlayerName?(id: string, playerName: string | null): Promise<User>;
}
