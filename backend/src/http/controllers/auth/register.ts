import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { makeRegisterUseCase } from "@/use-cases/factories/makeRegisterUseCase";
import { UserAlreadyExistsError } from "@/use-cases/errors/UserAlreadyExistsError";
import { issueTokens } from "./issueTokens";

export async function register(request: FastifyRequest, reply: FastifyReply) {
  const bodySchema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
  });
  const { email, password } = bodySchema.parse(request.body);

  try {
    const registerUseCase = makeRegisterUseCase();
    const { user } = await registerUseCase.execute({ email, password });

    const accessToken = issueTokens(request, reply, user);
    return reply.send({ accessToken });
  } catch (error) {
    if (error instanceof UserAlreadyExistsError) {
      return reply.status(409).send({ message: error.message });
    }
    throw error;
  }
}
