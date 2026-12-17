import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "./env.js";
import { PrismaClient } from "../generated/prisma/client.js";

const connectionString = env.DATABASE_URL || env.DIRECT_URL;

if (!connectionString) {
  throw new Error(
    "Database configuration missing: set DATABASE_URL (or DIRECT_URL) in backend/.env"
  );
}

const globalForPrisma = globalThis as unknown as {
  pgPool?: Pool;
  prisma?: PrismaClient;
};

const pool =
  globalForPrisma.pgPool ??
  new Pool({
    connectionString,
    min: env.NODE_ENV === "production" ? 2 : 0,
    max: env.NODE_ENV === "production" ? 10 : 5,
    idleTimeoutMillis: 60_000,
    connectionTimeoutMillis: 10_000,
  });

const adapter = new PrismaPg(pool);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (env.NODE_ENV !== "production") {
  globalForPrisma.pgPool = pool;
  globalForPrisma.prisma = prisma;
}

/**
 * Executes a lightweight read query to verify PostgreSQL connectivity
 * without exposing database credentials in logs or errors.
 */
export async function testDatabaseConnection(): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    const reason =
      error instanceof Error ? error.name : "UnknownDatabaseError";
    throw new Error(
      `Failed to connect to PostgreSQL database (${reason}). Verify DATABASE_URL and network access.`
    );
  }
}

export async function disconnectDatabase(): Promise<void> {
  await prisma.$disconnect();
  await pool.end();
}
