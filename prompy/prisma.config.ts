import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Next.js keeps local secrets in .env.local; Prisma CLI does not load env files itself.
config({ path: ".env.local", quiet: true });
config({ quiet: true });

// Migrations need a direct (non-pooled) connection. Use DIRECT_URL when set,
// otherwise derive it from Neon's pooled DATABASE_URL by dropping "-pooler".
const databaseUrl = process.env.DATABASE_URL ?? "";
const directUrl =
  process.env.DIRECT_URL ?? databaseUrl.replace("-pooler.", ".");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: directUrl },
});
