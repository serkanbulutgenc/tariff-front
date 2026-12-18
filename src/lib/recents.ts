/** The browser's Son Ziyaretler: the one instance and the queries on it. */
import { queryOptions } from "@tanstack/react-query";
import { recents } from "./recent";

let instance: ReturnType<typeof recents> | undefined;

export function browserRecents() {
	if (!instance) {
		const created = recents({
			baseUrl: window.location.origin,
			fetch: (request) => window.fetch(request),
			storage: window.localStorage,
		});
		// The debounce must not lose visits when the page is left.
		window.addEventListener("pagehide", () => created.flush());
		document.addEventListener("visibilitychange", () => {
			if (document.visibilityState === "hidden") created.flush();
		});
		instance = created;
	}
	return instance;
}

/** Keys carry the Üye, so that another Hesap on this browser sees none of it. */
export const recentKey = (email: string) => ["me", email, "recent"];

export const recentPageQuery = (email: string, page: number) =>
	queryOptions({
		queryKey: [...recentKey(email), "page", page],
		queryFn: () => browserRecents().list(page),
		staleTime: 0,
	});
