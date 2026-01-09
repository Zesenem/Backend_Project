import fastify from "fastify";
import fastifyCookie from "@fastify/cookie";
import fastifyJwt from "@fastify/jwt";
import fastifyCors from "@fastify/cors";
import { ZodError } from "zod";
import { env } from "@/config/env";
import { appRoutes } from "./http/routes";

export const app = fastify({
  logger: env.NODE_ENV === "production",
});

app.register(fastifyCookie);

app.register(fastifyJwt, {
  secret: env.JWT_SECRET,
  cookie: {
    cookieName: env.JWT_COOKIE_NAME,
    signed: false,
  },
  sign: {
    expiresIn: "10m",
  },
});

app.register(fastifyCors, {
  origin: [env.WEB_ORIGIN ?? "http://localhost:5173", "http://localhost:3333", "http://127.0.0.1:5173"],
  credentials: true,
  allowedHeaders: ["Content-Type", "Authorization"],
});

app.register(appRoutes);

app.setErrorHandler((error, _, reply) => {
  if (error instanceof ZodError) {
    return reply.status(422).send({
      message: "Validation error",
      issues: error.format(),
    });
  }

  if (env.NODE_ENV !== "production") {
    console.error(error);
  }

  return reply.status(500).send({
    message: "Internal server error",
  });
});
