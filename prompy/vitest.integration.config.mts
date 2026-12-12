import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Runs against the database in DATABASE_URL: npm run test:db
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./", import.meta.url)),
      "server-only": fileURLToPath(new URL("./tests/integration/server-only-stub.ts", import.meta.url)),
    },
  },
  test: { include: ["tests/integration/**/*.test.ts"], environment: "node", testTimeout: 30000 },
});
