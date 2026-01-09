import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { makeListItemsUseCase } from "@/use-cases/factories/makeListItemsUseCase";
import { makeGetItemUseCase } from "@/use-cases/factories/makeGetItemUseCase";

export async function listItems(request: FastifyRequest) {
  const querySchema = z.object({
    q: z.string().optional(),
    slot: z.string().optional(),
    limit: z.coerce.number().int().positive().default(50),
  });
  const { q, slot, limit } = querySchema.parse(request.query);

  const listUseCase = makeListItemsUseCase();

  if (slot) {
    const items = await listUseCase.bySlot(slot);
    return { items };
  }
  if (q) {
    const items = await listUseCase.searchByName(q, limit);
    return { items };
  }
  const items = await listUseCase.listAll();
  return { items };
}

export async function getItem(request: FastifyRequest, reply: FastifyReply) {
  const paramsSchema = z.object({
    itemId: z.coerce.number().int(),
  });
  const { itemId } = paramsSchema.parse(request.params);

  const getUseCase = makeGetItemUseCase();
  const item = await getUseCase.execute(itemId);
  if (!item) return reply.status(404).send({ message: "Item not found" });
  return { item };
}
