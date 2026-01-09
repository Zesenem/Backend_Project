import type { FastifyInstance } from "fastify";
import { verifyJwt } from "@/http/middlewares/verifyJwt";
import { profile } from "./profile";
import { updatePlayerName } from "./updatePlayerName";

export async function usersRoutes(app: FastifyInstance) {
  app.get("/me", { preHandler: verifyJwt }, profile);
  app.patch("/me", { preHandler: verifyJwt }, updatePlayerName);
}
