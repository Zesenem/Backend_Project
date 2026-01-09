import type { FastifyInstance } from "fastify";
import { getItem, listItems } from "./list";

export async function itemsRoutes(app: FastifyInstance) {
  app.get("/items", listItems);
  app.get("/items/:itemId", getItem);
}
