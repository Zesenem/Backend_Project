import type { FastifyInstance } from "fastify";
import { calculateLoadout } from "./calculate";

export async function calculatorRoutes(app: FastifyInstance) {
  app.post("/calculator/loadout", calculateLoadout);
}
