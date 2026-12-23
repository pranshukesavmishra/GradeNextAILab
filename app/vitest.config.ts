import { defineConfig } from "vitest/config";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@engine": fileURLToPath(new URL("./src/engine", import.meta.url)),
      "@ui": fileURLToPath(new URL("./src/ui", import.meta.url)),
      "@sims": fileURLToPath(new URL("./src/sims", import.meta.url)),
      "@labs": fileURLToPath(new URL("./src/labs", import.meta.url)),
    },
  },
  // the models are run for days of their own time: a busy machine must not call them wrong
  test: { environment: "node", include: ["src/**/*.test.ts"], testTimeout: 120000, setupFiles: ["./vitest.setup.ts"] },
});
