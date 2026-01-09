import type { FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { makeCalculateLoadoutUseCase } from "@/use-cases/factories/makeCalculateLoadoutUseCase";
import { makeListBankUseCase } from "@/use-cases/factories/makeListBankUseCase";
import type { UserBankItem } from "@/modules/bank/UserBankItem";
import type { CalculateLoadoutInput } from "@/modules/calculator/dto/CalculateLoadoutInput";

export async function calculateLoadout(request: FastifyRequest, reply: FastifyReply) {
  const bodySchema = z.object({
    userId: z.string().optional(),
    bank: z
      .array(
        z.object({
          itemId: z.coerce.number().int(),
          quantity: z.coerce.number().int().min(0),
        }),
      )
      .optional(),
    monsterId: z.coerce.number().int(),
    combatStyle: z.enum(["STAB", "SLASH", "CRUSH", "RANGED", "MAGIC"]),
    attackStyle: z.enum(["ACCURATE", "RAPID", "LONGRANGE", "CONTROLLED"]).optional(),
    stats: z.object({
      attack: z.number(),
      strength: z.number(),
      defence: z.number(),
      ranged: z.number(),
      magic: z.number(),
      prayer: z.number(),
    }),
    modifiers: z
      .object({
        accuracyMultiplier: z.number().optional(),
        meleeStrengthMultiplier: z.number().optional(),
        rangedStrengthMultiplier: z.number().optional(),
        magicDamageMultiplier: z.number().optional(),
      })
      .optional(),
    context: z
      .object({
        onSlayerTask: z.boolean().optional(),
        targetIsUndead: z.boolean().optional(),
      })
      .optional(),
  });

  const { userId, bank, ...rest } = bodySchema.parse(request.body);

  if (userId) {
    try {
      await request.jwtVerify();
    } catch {
      return reply.status(401).send({ message: "Unauthorized" });
    }

    if (request.user?.sub && request.user.sub !== userId) {
      return reply.status(403).send({ message: "Forbidden" });
    }
  }

  let bankItems: UserBankItem[] | { itemId: number; quantity: number }[] = [];
  if (bank && bank.length > 0) {
    bankItems = bank.filter((b) => b.quantity > 0);
  } else if (userId) {
    const listUseCase = makeListBankUseCase();
    const { bank: remote } = await listUseCase.execute(userId);
    bankItems = remote.filter((b) => b.quantity > 0);
  } else {
    return reply.status(400).send({ message: "Bank is required for calculation" });
  }

  const useCase = makeCalculateLoadoutUseCase();
  const modifiers = normalizeModifiers(rest.modifiers);
  const context = normalizeContext(rest.context);

  const input = {
    monsterId: rest.monsterId,
    combatStyle: rest.combatStyle,
    stats: rest.stats,
    bank: bankItems.map((b) => ({ itemId: b.itemId, quantity: b.quantity })),
    ...(rest.attackStyle ? { attackStyle: rest.attackStyle } : {}),
    ...(modifiers ? { modifiers } : {}),
    ...(context ? { context } : {}),
  };
  const result = await useCase.execute({ input });

  return { result };
}

type ModifiersInput = {
  accuracyMultiplier?: number | undefined;
  meleeStrengthMultiplier?: number | undefined;
  rangedStrengthMultiplier?: number | undefined;
  magicDamageMultiplier?: number | undefined;
};

type ContextInput = {
  onSlayerTask?: boolean | undefined;
  targetIsUndead?: boolean | undefined;
};

function normalizeModifiers(
  modifiers: ModifiersInput | undefined
): CalculateLoadoutInput["modifiers"] | undefined {
  if (!modifiers) return undefined;
  const next: NonNullable<CalculateLoadoutInput["modifiers"]> = {};
  if (modifiers.accuracyMultiplier !== undefined) {
    next.accuracyMultiplier = modifiers.accuracyMultiplier;
  }
  if (modifiers.meleeStrengthMultiplier !== undefined) {
    next.meleeStrengthMultiplier = modifiers.meleeStrengthMultiplier;
  }
  if (modifiers.rangedStrengthMultiplier !== undefined) {
    next.rangedStrengthMultiplier = modifiers.rangedStrengthMultiplier;
  }
  if (modifiers.magicDamageMultiplier !== undefined) {
    next.magicDamageMultiplier = modifiers.magicDamageMultiplier;
  }
  return Object.keys(next).length > 0 ? next : undefined;
}

function normalizeContext(
  context: ContextInput | undefined
): CalculateLoadoutInput["context"] | undefined {
  if (!context) return undefined;
  const next: NonNullable<CalculateLoadoutInput["context"]> = {};
  if (context.onSlayerTask !== undefined) {
    next.onSlayerTask = context.onSlayerTask;
  }
  if (context.targetIsUndead !== undefined) {
    next.targetIsUndead = context.targetIsUndead;
  }
  return Object.keys(next).length > 0 ? next : undefined;
}
