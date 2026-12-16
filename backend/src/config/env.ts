import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  FRONTEND_URL: z.string().url().default("http://localhost:3000"),
  CORS_ORIGINS: z.string().optional().default(""),
  DATABASE_URL: z.string().optional().default(""),
  DIRECT_URL: z.string().optional().default(""),
  JWT_SECRET: z.string().optional().default(""),
  JWT_EXPIRES_IN: z.string().min(1).default("1d"),
  ADMIN_NAME: z.string().optional().default(""),
  ADMIN_EMAIL: z.string().optional().default(""),
  ADMIN_PASSWORD: z.string().optional().default(""),
  SMTP_HOST: z.string().optional().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(""),
  SMTP_PASS: z.string().optional().default(""),
  SMTP_FROM: z.string().optional().default(""),
  COMPANY_TIMEZONE: z.string().min(1).default("Asia/Kolkata"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    "Invalid environment configuration:",
    parsedEnv.error.flatten().fieldErrors
  );
  process.exit(1);
}

export const env = parsedEnv.data;

export function getAllowedOrigins(): Set<string> {
  const origins = new Set<string>();
  const candidates = [
    env.FRONTEND_URL,
    ...env.CORS_ORIGINS.split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  ];

  for (const raw of candidates) {
    try {
      origins.add(new URL(raw).origin);
    } catch {
      // Ignore malformed entries in optional CORS_ORIGINS
    }
  }

  return origins;
}
