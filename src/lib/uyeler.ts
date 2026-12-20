/**
 * The panel's side of /api/v1/yonetim/uyeler/. Call it in the browser only; the
 * SSR server has no token.
 */
import { queryOptions } from "@tanstack/react-query";
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";
import { messages } from "./messages";

export type Uye = components["schemas"]["Uye"];
export type UyePage = components["schemas"]["UyePage"];

type Dependencies = {
	/** Empty in a browser: the API is on the page's own origin. */
	baseUrl: string;
	fetch: (request: Request) => Promise<Response>;
	storage: Pick<Storage, "getItem">;
};

type Reply<T> = {
	data?: T;
	error?: { code?: string; message?: string };
	response: Response;
};

type Options = { headers: Record<string, string>; signal: AbortSignal };

export function uyeClient({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	/** Throws an Error with something to tell. */
	async function send<T>(
		request: (options: Options) => Promise<Reply<T>>,
	): Promise<T> {
		let reply: Reply<T>;
		try {
			reply = await request({
				headers: { "X-Session-Token": storage.getItem(TOKEN_KEY) ?? "" },
				signal: AbortSignal.timeout(20_000),
			});
		} catch {
			throw new Error(messages.uyeler.failed);
		}
		const { response, data, error } = reply;
		if (response.ok) return data as T;
		if (error?.code === "uye_not_found" && error.message) {
			throw new Error(error.message);
		}
		// The guard's 404: the Oturum is no longer a Yönetici's.
		throw new Error(
			error?.code === "not_found"
				? messages.uyeler.noAccess
				: messages.uyeler.failed,
		);
	}

	const path = (id: number) => ({ path: { uye_id: id } });

	return {
		/** In the body: an address must not end up in a URL, so in no access log. */
		search: (q: string, page: number) =>
			send<UyePage>((options) =>
				api.POST("/api/v1/yonetim/uyeler/search/", {
					body: { q, page },
					...options,
				}),
			),
		disable: (id: number) =>
			send<Uye>((options) =>
				api.POST("/api/v1/yonetim/uyeler/{uye_id}/disable/", {
					params: path(id),
					...options,
				}),
			),
		enable: (id: number) =>
			send<Uye>((options) =>
				api.POST("/api/v1/yonetim/uyeler/{uye_id}/enable/", {
					params: path(id),
					...options,
				}),
			),
		remove: (id: number) =>
			send<void>((options) =>
				api.DELETE("/api/v1/yonetim/uyeler/{uye_id}/", {
					params: path(id),
					...options,
				}),
			),
	};
}

export const browserUyeler = () =>
	uyeClient({
		baseUrl: "",
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});

export const uyeListKey = ["yonetim", "uyeler"];

/** Addresses are not kept once the page is left. */
export const uyeListQuery = (q: string, page: number) =>
	queryOptions({
		queryKey: [...uyeListKey, q, page],
		queryFn: () => browserUyeler().search(q, page),
		staleTime: 0,
		gcTime: 0,
		retry: false,
	});
