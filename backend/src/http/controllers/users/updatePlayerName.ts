import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { makeUpdatePlayerNameUseCase } from "@/use-cases/factories/makeUpdatePlayerNameUseCase";
import { UserNotFoundError } from "@/use-cases/errors/UserNotFoundError";

export async function updatePlayerName(request: FastifyRequest, reply: FastifyReply) {
  const bodySchema = z.object({
    playerName: z.string().min(1).max(32).nullable(),
  });
  const { playerName } = bodySchema.parse(request.body);

  try {
    const updateUseCase = makeUpdatePlayerNameUseCase();
    const { user } = await updateUseCase.execute({ userId: request.user.sub, playerName });
    return reply.send({ userId: user.id, email: user.email, playerName: user.playerName ?? null });
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      return reply.status(404).send({ message: error.message });
    }
    throw error;
  }
}
