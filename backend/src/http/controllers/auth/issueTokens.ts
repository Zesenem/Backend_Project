import type { FastifyReply, FastifyRequest } from "fastify";
import type { User } from "@/modules/users/User";
import { env } from "@/config/env";

type AuthUser = Pick<User, "id" | "email">;

export function issueTokens(request: FastifyRequest, reply: FastifyReply, user: AuthUser): string {
  const accessToken = request.server.jwt.sign(
    { sub: user.id, email: user.email },
    { expiresIn: "15m" },
  );
  const refreshToken = request.server.jwt.sign(
    { sub: user.id, email: user.email },
    { expiresIn: "7d" },
  );

  const cookieName = env.JWT_COOKIE_NAME || "token";
  reply.setCookie(cookieName, refreshToken, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
  });

  return accessToken;
}
