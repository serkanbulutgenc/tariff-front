import { createIsomorphicFn } from "@tanstack/react-start";
import { getRequestUrl } from "@tanstack/react-start/server";

/**
 * The public origin of the site, as the visitor addressed it: the reverse proxy
 * passes on the Host header and sets X-Forwarded-Proto.
 */
export const siteOrigin = createIsomorphicFn()
	.server(() => getRequestUrl({ xForwardedProto: true }).origin)
	.client(() => window.location.origin);
