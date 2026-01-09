import type { FastifyInstance } from "fastify";
import { getMonster, listMonsters } from "./list";

export async function monstersRoutes(app: FastifyInstance) {
  app.get("/monsters", listMonsters);
  app.get("/monsters/:monsterId", getMonster);
}
