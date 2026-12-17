import { createIsomorphicFn } from "@tanstack/react-start";

/**
 * Sends an error caught by a route's error boundary to Sentry. Only the server
 * render reports (the browser has no Sentry), and the SDK is imported there
 * only, so it stays out of the client bundle.
 */
export const reportError = createIsomorphicFn()
	.server(async (error: unknown) => {
		const { captureServerError } = await import("./sentry.server");
		captureServerError(error);
	})
	.client(() => {});
