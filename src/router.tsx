import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { ErrorFallback, NotFound } from "./components/fallbacks";
import { getContext } from "./integrations/tanstack-query/root-provider";
import { cspNonce } from "./lib/nonce";
import { parseQueryString, stringifyQueryString } from "./lib/search";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
	const context = getContext();

	const router = createTanStackRouter({
		routeTree,
		context,
		parseSearch: parseQueryString,
		stringifySearch: stringifyQueryString,
		scrollRestoration: true,
		defaultPreload: "intent",
		defaultPreloadStaleTime: 0,
		defaultNotFoundComponent: NotFound,
		defaultErrorComponent: ErrorFallback,
		ssr: { nonce: cspNonce() },
	});

	setupRouterSsrQueryIntegration({ router, queryClient: context.queryClient });

	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
