import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { makeListMonstersUseCase } from "@/use-cases/factories/makeListMonstersUseCase";
import { makeGetMonsterUseCase } from "@/use-cases/factories/makeGetMonsterUseCase";

export async function listMonsters(request: FastifyRequest) {
  const querySchema = z.object({
    q: z.string().optional(),
    limit: z.coerce.number().int().positive().default(50),
  });
  const { q, limit } = querySchema.parse(request.query);

  const listUseCase = makeListMonstersUseCase();
  if (q) {
    const monsters = await listUseCase.searchByName(q, limit);
    return { monsters };
  }
  const monsters = await listUseCase.listAll();
  return { monsters };
}

export async function getMonster(request: FastifyRequest, reply: FastifyReply) {
  const paramsSchema = z.object({
    monsterId: z.coerce.number().int(),
  });
  const { monsterId } = paramsSchema.parse(request.params);

  const getUseCase = makeGetMonsterUseCase();
  const monster = await getUseCase.execute(monsterId);
  if (!monster) return reply.status(404).send({ message: "Monster not found" });
  return { monster };
}
