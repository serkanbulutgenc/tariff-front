import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const config = defineConfig({
	resolve: { tsconfigPaths: true },
	plugins: [
		devtools(),
		tailwindcss(),
		tanstackStart(),
		// In dev the browser's relative /api calls are forwarded to Django. Nitro
		// answers before Vite's `server.proxy`, so the proxy has to be Nitro's.
		nitro({
			plugins: ["./server/sentry-plugin.ts"],
			devProxy: {
				"/api/**": {
					target: process.env.API_INTERNAL_URL || "http://127.0.0.1:8000",
					changeOrigin: true,
				},
				// What the panel uploaded; Caddy sends it to Django in production.
				"/media/**": {
					target: process.env.API_INTERNAL_URL || "http://127.0.0.1:8000",
					changeOrigin: true,
				},
			},
		}),
		viteReact(),
		babel({ presets: [reactCompilerPreset()] }),
	],
});

export default config;
