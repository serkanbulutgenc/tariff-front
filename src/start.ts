import {
	createCsrfMiddleware,
	createMiddleware,
	createStart,
} from "@tanstack/react-start";
import { contentSecurityPolicy, keepNonceOnScripts } from "./lib/csp";

// Start adds this by itself only while there is no start entry.
const csrfMiddleware = createCsrfMiddleware({
	filter: (ctx) => ctx.handlerType === "serverFn",
});

/** A fresh nonce for each response, shared with the router's render. */
const cspMiddleware = createMiddleware().server(async ({ next }) => {
	const nonce = crypto.randomUUID().replaceAll("-", "");
	const result = await next({ context: { nonce } });
	// Vite's dev server injects its own inline scripts.
	if (!import.meta.env.PROD) return result;

	const { response } = result;
	const headers = new Headers(response.headers);
	headers.set("Content-Security-Policy", contentSecurityPolicy(nonce));
	let body: BodyInit | null = response.body;
	if (headers.get("content-type")?.startsWith("text/html")) {
		body = keepNonceOnScripts(await response.text(), nonce);
		headers.delete("content-length");
	}
	return new Response(body, {
		status: response.status,
		statusText: response.statusText,
		headers,
	});
});

export const startInstance = createStart(() => ({
	requestMiddleware: [csrfMiddleware, cspMiddleware],
}));
