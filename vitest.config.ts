import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    setupFiles: ["./test/setup.ts"],
    // The database tests share one database; run files one after another.
    fileParallelism: false,
    // Agent worktrees live under .claude/; their copies of the tests must not run here.
    exclude: ["**/node_modules/**", ".claude/**", "productions/**"], // productions/ has its own node:test suites
  },
});
