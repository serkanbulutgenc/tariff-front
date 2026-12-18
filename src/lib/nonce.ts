import {
	createIsomorphicFn,
	getGlobalStartContext,
} from "@tanstack/react-start";

/**
 * This response's CSP nonce, for the server render's inline scripts. The browser
 * adds none, so it needs no nonce.
 */
export const cspNonce = createIsomorphicFn()
	.server(
		() => (getGlobalStartContext() as { nonce?: string } | undefined)?.nonce,
	)
	.client(() => undefined);
