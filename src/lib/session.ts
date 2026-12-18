import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { type AuthClient, type AuthResult, authClient } from "./auth";

let client: AuthClient | undefined;

/** The browser's one auth client. */
export function browserAuth(): AuthClient {
	client ??= authClient({
		fetch: (url, init) => window.fetch(url, init),
		storage: window.localStorage,
	});
	return client;
}

const key = ["session"];

/**
 * Who is using this browser. Undefined on the server and until the browser has
 * asked, so that the server renders the same page for everyone.
 */
export function useSession() {
	const queryClient = useQueryClient();
	const [mounted, setMounted] = useState(false);
	useEffect(() => {
		setMounted(true);
		// Another tab logged in or out.
		const refresh = () => queryClient.invalidateQueries({ queryKey: key });
		window.addEventListener("storage", refresh);
		return () => window.removeEventListener("storage", refresh);
	}, [queryClient]);

	const { data } = useQuery({
		queryKey: key,
		queryFn: () => browserAuth().session(),
		enabled: mounted,
		retry: false,
		staleTime: 60_000,
	});

	return {
		session: data,
		setSession: (next: AuthResult) => {
			queryClient.setQueryData(key, next);
		},
	};
}
