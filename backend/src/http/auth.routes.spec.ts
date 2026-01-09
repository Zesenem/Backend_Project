import { describe, it, expect, beforeEach, vi } from "vitest";
import { app } from "@/app";
import type { User } from "@/modules/users/User";

const userStore = vi.hoisted(() => [] as User[]);

vi.mock("@/infra/repositories/prisma/PrismaUserRepository", () => {
  class MockRepo {
    async create(email: string, passwordHash: string) {
      const user: User = {
        id: `user-${userStore.length + 1}`,
        email,
        password: passwordHash,
        createdAt: new Date(),
        playerName: null,
      };
      userStore.push(user);
      return user;
    }

    async findByEmail(email: string) {
      return userStore.find((u) => u.email === email) ?? null;
    }

    async findById(id: string) {
      return userStore.find((u) => u.id === id) ?? null;
    }

    async updatePlayerName(id: string, playerName: string | null) {
      const user = userStore.find((u) => u.id === id);
      if (!user) throw new Error("not found");
      user.playerName = playerName;
      return user;
    }
  }

  return { PrismaUserRepository: MockRepo };
});

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn(async (pwd: string) => `hashed:${pwd}`),
    compare: vi.fn(async (pwd: string, hash: string) => hash === `hashed:${pwd}`),
  },
}));

describe("Auth routes", () => {
  beforeEach(() => {
    userStore.length = 0;
    process.env.JWT_SECRET = process.env.JWT_SECRET ?? "test-secret";
  });

  it("registers a user and returns access token and refresh cookie", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { accessToken?: string };
    expect(body.accessToken).toBeDefined();

    const cookies = response.cookies;
    const refreshCookie = cookies.find((c) => c.name.includes("gearsage_token") || c.name.includes("token"));
    expect(refreshCookie).toBeDefined();
  });

  it("prevents duplicate registration", async () => {
    await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });

    const response = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });

    expect(response.statusCode).toBe(409);
  });

  it("logs in a user and returns tokens", async () => {
    await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "user@example.com", password: "secret123" },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { accessToken?: string };
    expect(body.accessToken).toBeDefined();
  });

  it("refreshes tokens from refresh cookie", async () => {
    const register = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });

    const refreshCookie = register.cookies.find(
      (c) => c.name.includes("gearsage_token") || c.name.includes("token"),
    );
    expect(refreshCookie).toBeDefined();

    const response = await app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: {
        cookie: `${refreshCookie!.name}=${refreshCookie!.value}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { accessToken?: string };
    expect(body.accessToken).toBeDefined();
  });

  it("returns current user from /me with access token", async () => {
    const login = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "user@example.com", password: "secret123" },
    });
    const { accessToken } = login.json() as { accessToken: string };

    const response = await app.inject({
      method: "GET",
      url: "/me",
      headers: {
        authorization: `Bearer ${accessToken}`,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json() as { userId?: string; email?: string };
    expect(body.email).toBe("user@example.com");
  });
});
