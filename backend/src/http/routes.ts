import type { FastifyInstance } from "fastify";
import { authRoutes } from "./controllers/auth/routes";
import { bankRoutes } from "./controllers/bank/routes";
import { calculatorRoutes } from "./controllers/calculator/routes";
import { itemsRoutes } from "./controllers/items/routes";
import { monstersRoutes } from "./controllers/monsters/routes";
import { usersRoutes } from "./controllers/users/routes";

export async function appRoutes(app: FastifyInstance) {
  app.get("/health", async () => ({ status: "ok" }));

  app.register(authRoutes);
  app.register(usersRoutes);
  app.register(bankRoutes);
  app.register(calculatorRoutes);
  app.register(itemsRoutes);
  app.register(monstersRoutes);
}
