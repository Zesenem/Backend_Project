import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { makeListBankUseCase } from "@/use-cases/factories/makeListBankUseCase";
import { makeUpsertBankItemUseCase } from "@/use-cases/factories/makeUpsertBankItemUseCase";
import { makeDeleteBankItemUseCase } from "@/use-cases/factories/makeDeleteBankItemUseCase";
import { makeReplaceBankUseCase } from "@/use-cases/factories/makeReplaceBankUseCase";
import { ensureSameUser } from "@/http/middlewares/ensureSameUser";

const bankUpdateThrottle = new Map<string, number>();
const MAX_BANK_ITEMS = 960;

export async function bankRoutes(app: FastifyInstance) {
  app.get(
    "/users/:userId/bank",
    { preHandler: ensureSameUser },
    async (request) => {
      const paramsSchema = z.object({
        userId: z.string(),
      });
      const { userId } = paramsSchema.parse(request.params);
      const listUseCase = makeListBankUseCase();
      const { bank } = await listUseCase.execute(userId);
      return { bank };
    },
  );

  app.put(
    "/users/:userId/bank",
    { preHandler: ensureSameUser },
    async (request, reply) => {
      const paramsSchema = z.object({
        userId: z.string(),
      });
      const bodySchema = z.object({
        bank: z.array(
          z.object({
            itemId: z.coerce.number().int(),
            quantity: z.coerce.number().int().min(0),
          })
        ),
      });

      const { userId } = paramsSchema.parse(request.params);
      const { bank } = bodySchema.parse(request.body);

      const replaceUseCase = makeReplaceBankUseCase();
      try {
        const result = await replaceUseCase.execute({
          userId,
          bank,
          limit: MAX_BANK_ITEMS,
        });
        return { count: result.count };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Bank update failed";
        return reply.status(400).send({ message });
      }
    }
  );

  app.put(
    "/users/:userId/bank/:itemId",
    { preHandler: ensureSameUser },
    async (request, reply) => {
      const paramsSchema = z.object({
        userId: z.string(),
        itemId: z.coerce.number().int(),
      });
      const bodySchema = z.object({
        quantity: z.coerce.number().int().min(0),
      });

      const { userId, itemId } = paramsSchema.parse(request.params);
      const { quantity } = bodySchema.parse(request.body);

      const now = Date.now();
      const last = bankUpdateThrottle.get(userId) ?? 0;
      if (now - last < 300) {
        return reply.status(429).send({ message: "Too many bank updates, slow down" });
      }
      bankUpdateThrottle.set(userId, now);

      const listUseCase = makeListBankUseCase();
      const { bank: currentBank } = await listUseCase.execute(userId);
      const upsertUseCase = makeUpsertBankItemUseCase();

      if (quantity === 0) {
        const deleteUseCase = makeDeleteBankItemUseCase();
        await deleteUseCase.execute(userId, itemId);
        return reply.status(204).send();
      }

      if (!currentBank.find((b) => b.itemId === itemId) && currentBank.length >= MAX_BANK_ITEMS) {
        return reply.status(400).send({ message: "Bank item limit reached" });
      }

      const bankItem = await upsertUseCase.execute({
        userId,
        itemId,
        quantity,
        currentCount: currentBank.length,
        limit: MAX_BANK_ITEMS,
      });
      return { bankItem };
    },
  );

  app.delete(
    "/users/:userId/bank/:itemId",
    { preHandler: ensureSameUser },
    async (request, reply) => {
      const paramsSchema = z.object({
        userId: z.string(),
        itemId: z.coerce.number().int(),
      });
      const { userId, itemId } = paramsSchema.parse(request.params);

      const now = Date.now();
      const last = bankUpdateThrottle.get(userId) ?? 0;
      if (now - last < 300) {
        return reply.status(429).send({ message: "Too many bank updates, slow down" });
      }
      bankUpdateThrottle.set(userId, now);

      const deleteUseCase = makeDeleteBankItemUseCase();
      await deleteUseCase.execute(userId, itemId);
      return reply.status(204).send();
    },
  );
}
