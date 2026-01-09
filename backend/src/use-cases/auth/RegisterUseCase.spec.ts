import { describe, it, expect, beforeEach } from "vitest";
import { RegisterUseCase } from "./RegisterUseCase";
import { UserAlreadyExistsError } from "../errors/UserAlreadyExistsError";
import type { UserRepository } from "@/modules/users/UserRepository";
import type { User } from "@/modules/users/User";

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

describe("RegisterUseCase", () => {
  let repo: InMemoryUserRepo;
  let sut: RegisterUseCase;

  beforeEach(() => {
    repo = new InMemoryUserRepo();
    sut = new RegisterUseCase(repo);
  });

  it("registers a new user with hashed password", async () => {
    const { user } = await sut.execute({ email: "a@test.com", password: "secret123" });
    expect(user.id).toBeDefined();
    expect(user.email).toBe("a@test.com");
    expect(user.password).not.toBe("secret123");
  });

  it("throws if email already exists", async () => {
    await sut.execute({ email: "dup@test.com", password: "pass" });
    await expect(sut.execute({ email: "dup@test.com", password: "pass2" })).rejects.toBeInstanceOf(
      UserAlreadyExistsError,
    );
  });
});
