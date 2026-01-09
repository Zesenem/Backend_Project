import type { FastifyInstance } from "fastify";
import { authenticate } from "./authenticate";
import { register } from "./register";
import { refresh } from "./refresh";

export async function authRoutes(app: FastifyInstance) {
  app.post("/auth/register", register);
  app.post("/auth/login", authenticate);
  app.post("/auth/refresh", refresh);
}
