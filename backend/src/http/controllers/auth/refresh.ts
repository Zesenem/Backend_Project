import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "@/config/env";
import { makeGetUserProfileUseCase } from "@/use-cases/factories/makeGetUserProfileUseCase";
import { UserNotFoundError } from "@/use-cases/errors/UserNotFoundError";
import { issueTokens } from "./issueTokens";

export async function refresh(request: FastifyRequest, reply: FastifyReply) {
  const cookieName = env.JWT_COOKIE_NAME || "token";
  const cookieToken = request.cookies?.[cookieName];
  const bearer = request.headers.authorization?.startsWith("Bearer ")
    ? request.headers.authorization.slice("Bearer ".length)
    : undefined;

  try {
    const decoded =
      cookieToken !== undefined
        ? await request.server.jwt.verify<{ sub: string; email?: string }>(cookieToken)
        : bearer
          ? await request.server.jwt.verify<{ sub: string; email?: string }>(bearer)
          : await request.jwtVerify<{ sub: string; email?: string }>({ onlyCookie: true });

    if (!decoded?.sub) return reply.status(401).send({ message: "Invalid token" });

    const getProfileUseCase = makeGetUserProfileUseCase();
    let user;
    try {
      ({ user } = await getProfileUseCase.execute({ userId: decoded.sub }));
    } catch (error) {
      if (error instanceof UserNotFoundError) {
        return reply.status(401).send({ message: "Invalid token" });
      }
      throw error;
    }

    const accessToken = issueTokens(request, reply, user);
    return reply.send({ accessToken });
  } catch {
    return reply.status(401).send({ message: "Invalid token" });
  }
}
