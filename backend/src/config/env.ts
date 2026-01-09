import "dotenv/config";
import z from "zod";

const envSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "production", "test", "dev", "prod"])
      .default("development"),
    PORT: z.coerce.number().default(3333),
    DATABASE_URL: z.url(),
    JWT_SECRET: z.string(),
    JWT_COOKIE_NAME: z.string().default("gearsage_token"),
    WEB_ORIGIN: z.string().optional(),
    OSRS_WIKI_USER_AGENT: z.string().default(""),
    PRICE_REFRESH_MINUTES: z.coerce.number().default(0),
  })
  .transform((env) => ({
    ...env,
    NODE_ENV:
      env.NODE_ENV === "dev"
        ? "development"
        : env.NODE_ENV === "prod"
          ? "production"
          : env.NODE_ENV,
  }));

const _env = envSchema.safeParse(process.env);

if (!_env.success) {
  console.error("Invalid environment variables", _env.error.format());
  throw new Error("Invalid environment variables.");
}

export const env = _env.data;
