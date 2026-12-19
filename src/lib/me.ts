/**
 * The browser's side of /api/v1/me/: the Üye's own data, authenticated by the
 * Oturum token. Call it in the browser only; the SSR server has no token.
 */
import createClient from "openapi-fetch";
import type { components, paths } from "./api/schema.gen";
import { TOKEN_KEY } from "./auth";

/** A saved Kod, in every collection. */
export type SavedRecord = components["schemas"]["Record"];
export type RecordPage = components["schemas"]["RecordPage"];

export type MeResult<T> =
	| { status: "ok"; data: T }
	/** No Oturum, or one that has ended. */
	| { status: "anonymous" }
	/** A collection is full; `message` says so. */
	| { status: "limit"; message: string }
	/** The password was not accepted, or not tried; `message` says which. */
	| { status: "refused"; message: string }
	| { status: "error" };

export type Dependencies = {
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

/** How every /me/ request is sent and its answer read. */
export function meRequests({ baseUrl, fetch, storage }: Dependencies) {
	const api = createClient<paths>({ baseUrl, fetch });

	async function send<T>(
		request: (options: Options) => Promise<Reply<T>>,
	): Promise<MeResult<T>> {
		const token = storage.getItem(TOKEN_KEY);
		if (!token) return { status: "anonymous" };
		let reply: Reply<T>;
		try {
			reply = await request({
				headers: { "X-Session-Token": token },
				signal: AbortSignal.timeout(20_000),
			});
		} catch {
			return { status: "error" };
		}
		const { response, error, data } = reply;
		if (response.ok) return { status: "ok", data: data as T };
		if (response.status === 401) return { status: "anonymous" };
		if (error?.code === "limit_reached") {
			return { status: "limit", message: error.message ?? "" };
		}
		if (error?.code === "wrong_password" || error?.code === "rate_limited") {
			return { status: "refused", message: error.message ?? "" };
		}
		return { status: "error" };
	}

	return { api, send };
}

export function favoritesClient(dependencies: Dependencies) {
	const { api, send } = meRequests(dependencies);

	const list = (page: number) =>
		send<RecordPage>((options) =>
			api.GET("/api/v1/me/favorites/", {
				params: { query: { page } },
				...options,
			}),
		);

	return {
		list,
		/** Every Favori's Kod: what tells which star is filled. */
		async codes(): Promise<MeResult<string[]>> {
			const codes: string[] = [];
			for (let page = 1; ; page++) {
				const result = await list(page);
				if (result.status !== "ok") return result;
				const { results, count, page_size } = result.data;
				codes.push(...results.map((record) => record.code));
				if (page * page_size >= count) return { status: "ok", data: codes };
			}
		},
		add: (code: string) =>
			send<SavedRecord>((options) =>
				api.PUT("/api/v1/me/favorites/{code}/", {
					params: { path: { code } },
					...options,
				}),
			),
		remove: (code: string) =>
			send<undefined>((options) =>
				api.DELETE("/api/v1/me/favorites/{code}/", {
					params: { path: { code } },
					...options,
				}),
			),
	};
}
