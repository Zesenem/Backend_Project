import { describe, it, expect, beforeEach } from "vitest";
import { AuthenticateUseCase } from "./AuthenticateUseCase";
import type { UserRepository } from "@/modules/users/UserRepository";
import type { User } from "@/modules/users/User";
import { InvalidCredentialsError } from "../errors/InvalidCredentialsError";
import bcrypt from "bcryptjs";

class InMemoryUserRepo implements UserRepository {
  users: User[] = [];
  async create(email: string, passwordHash: string): Promise<User> {
    const user: User = { id: `user-${this.users.length + 1}`, email, password: passwordHash, createdAt: new Date() };
    this.users.push(user);
    return user;
  }
  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((u) => u.email === email) ?? null;
  }
  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }
}

describe("AuthenticateUseCase", () => {
  let repo: InMemoryUserRepo;
  let sut: AuthenticateUseCase;

  beforeEach(async () => {
    repo = new InMemoryUserRepo();
    sut = new AuthenticateUseCase(repo);
    const hash = await bcrypt.hash("secret123", 10);
    await repo.create("a@test.com", hash);
  });

  it("authenticates with valid credentials", async () => {
    const { user } = await sut.execute({ email: "a@test.com", password: "secret123" });
    expect(user.email).toBe("a@test.com");
  });

  it("rejects invalid email", async () => {
    await expect(sut.execute({ email: "nope@test.com", password: "secret123" })).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );
  });

  it("rejects invalid password", async () => {
    await expect(sut.execute({ email: "a@test.com", password: "wrong" })).rejects.toBeInstanceOf(
      InvalidCredentialsError,
    );
  });
});
