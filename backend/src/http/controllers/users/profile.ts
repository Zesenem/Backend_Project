import type { FastifyReply, FastifyRequest } from "fastify";
import { makeGetUserProfileUseCase } from "@/use-cases/factories/makeGetUserProfileUseCase";
import { UserNotFoundError } from "@/use-cases/errors/UserNotFoundError";

export async function profile(request: FastifyRequest, reply: FastifyReply) {
  try {
    const getUserProfile = makeGetUserProfileUseCase();
    const { user } = await getUserProfile.execute({ userId: request.user.sub });
    return reply.send({ userId: user.id, email: user.email, playerName: user.playerName ?? null });
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      return reply.status(404).send({ message: error.message });
    }
    throw error;
  }
}
