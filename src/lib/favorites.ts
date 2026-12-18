/** The browser's Favoriler: its client and the queries on it. */
import { queryOptions } from "@tanstack/react-query";
import { favoritesClient } from "./me";

let client: ReturnType<typeof favoritesClient> | undefined;

export function browserFavorites() {
	client ??= favoritesClient({
		baseUrl: window.location.origin,
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});
	return client;
}

/**
 * Keys carry the Üye, so that another Hesap on this browser sees none of it.
 * Never fresh: another tab or device may have changed the Favoriler.
 */
export const favoritesKey = (email: string) => ["me", email, "favorites"];

export const favoriteCodesKey = (email: string) => [
	...favoritesKey(email),
	"codes",
];

export const favoriteCodesQuery = (email: string) =>
	queryOptions({
		queryKey: favoriteCodesKey(email),
		queryFn: () => browserFavorites().codes(),
		staleTime: 0,
	});

export const favoritePageQuery = (email: string, page: number) =>
	queryOptions({
		queryKey: [...favoritesKey(email), "page", page],
		queryFn: () => browserFavorites().list(page),
		staleTime: 0,
	});
