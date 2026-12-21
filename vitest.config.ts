import { defineConfig } from "vitest/config";

// Kept apart from vite.config.ts: tests cover pure logic only, so the Start,
// Nitro and devtools plugins are not needed.
export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		environment: "node",
		include: ["src/**/*.test.{ts,tsx}"],
	},
});
