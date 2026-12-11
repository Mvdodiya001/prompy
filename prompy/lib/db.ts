import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "./generated/prisma/client";

// One Prisma client per server process. In development Next.js reloads modules,
// so keep the instance on globalThis to avoid opening a new pool on every edit.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function getClient(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;
  // Without DATABASE_URL (for example while `next build` collects route
  // config) the client is still constructed, because Better Auth's adapter
  // touches it at import time. Any query then fails, naming the missing
  // variable, instead of the build crashing.
  const connectionString =
    process.env.DATABASE_URL || "postgresql://DATABASE_URL-is-not-set.invalid/prompy";
  const client = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  // Cache in every environment: one pool per server instance.
  globalForPrisma.prisma = client;
  return client;
}

/**
 * The client is created on first use, not on import, so importing this module
 * never needs a database connection.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
