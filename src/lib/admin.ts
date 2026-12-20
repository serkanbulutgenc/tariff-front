/**
 * The browser's side of /api/v1/yonetim/, which answers 404 to everyone but a
 * Yönetici: a staff Hesap whose Oturum was opened with the authenticator code.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";

export type Yonetici = { email: string };

type Dependencies = {
	/** Empty in a browser: the API is on the page's own origin. */
	baseUrl: string;
	fetch: (request: Request) => Promise<Response>;
	storage: Pick<Storage, "getItem">;
};

/** Null for anyone who is not a Yönetici; throws when that cannot be told. */
export async function yonetici({
	baseUrl,
	fetch,
	storage,
}: Dependencies): Promise<Yonetici | null> {
	const token = storage.getItem(TOKEN_KEY);
	if (!token) return null;
	const api = createClient<paths>({ baseUrl, fetch });
	const { data, response } = await api.GET("/api/v1/yonetim/oturum/", {
		headers: { "X-Session-Token": token },
		signal: AbortSignal.timeout(20_000),
	});
	if (data) return data;
	if (response.status === 404) return null;
	throw new Error(`yonetim/oturum: ${response.status}`);
}

/** In the browser only: the server has no token. */
export const yoneticiQuery = () =>
	queryOptions({
		queryKey: ["yonetici"],
		queryFn: () =>
			yonetici({
				baseUrl: "",
				fetch: (request) => window.fetch(request),
				storage: window.localStorage,
			}),
		// Asked again on each visit: the Oturum may have changed.
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
