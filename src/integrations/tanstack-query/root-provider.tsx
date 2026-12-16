import { QueryClient } from "@tanstack/react-query";

export function getContext() {
	const queryClient = new QueryClient({
		// Same lifetime as the API's Cache-Control, so hydration does not refetch.
		defaultOptions: { queries: { staleTime: 5 * 60 * 1000 } },
	});

	return {
		queryClient,
	};
}
export default function TanstackQueryProvider() {}
