import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

const paramsSchema = z.object({
  userId: z.string(),
});

export async function ensureSameUser(request: FastifyRequest, reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch {
    return reply.status(401).send({ message: "Unauthorized" });
  }

  const parsed = paramsSchema.safeParse(request.params);
  if (!parsed.success) return;

  const paramUserId = parsed.data.userId;
  if (request.user?.sub && request.user.sub !== paramUserId) {
    return reply.status(403).send({ message: "Forbidden" });
  }
}
