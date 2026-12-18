/** The Üye's Listeler: their client, the browser's one, and the queries on it. */
import { queryOptions } from "@tanstack/react-query";
import type { components } from "./api/schema.gen";
import {
	type Dependencies,
	meRequests,
	type RecordPage,
	type SavedRecord,
} from "./me";

export type SavedList = components["schemas"]["SavedList"];
export type SavedListPage = components["schemas"]["SavedListPage"];
export type EntryChange = components["schemas"]["EntryChange"];

/** The longest the server takes. */
export const MAX_LIST_NAME = 100;
export const MAX_NOTE = 200;

export function listsClient(dependencies: Dependencies) {
	const { api, send } = meRequests(dependencies);

	return {
		list: (page: number) =>
			send<SavedListPage>((options) =>
				api.GET("/api/v1/me/lists/", {
					params: { query: { page } },
					...options,
				}),
			),
		create: (name: string) =>
			send<SavedList>((options) =>
				api.POST("/api/v1/me/lists/", { body: { name }, ...options }),
			),
		rename: (list_id: string, name: string) =>
			send<SavedList>((options) =>
				api.PATCH("/api/v1/me/lists/{list_id}/", {
					params: { path: { list_id } },
					body: { name },
					...options,
				}),
			),
		remove: (list_id: string) =>
			send<undefined>((options) =>
				api.DELETE("/api/v1/me/lists/{list_id}/", {
					params: { path: { list_id } },
					...options,
				}),
			),
		entries: (list_id: string, page: number) =>
			send<RecordPage>((options) =>
				api.GET("/api/v1/me/lists/{list_id}/entries/", {
					params: { path: { list_id }, query: { page } },
					...options,
				}),
			),
		add: (list_id: string, code: string) =>
			send<SavedRecord>((options) =>
				api.PUT("/api/v1/me/lists/{list_id}/entries/{code}/", {
					params: { path: { list_id, code } },
					...options,
				}),
			),
		change: (list_id: string, code: string, body: EntryChange) =>
			send<SavedRecord>((options) =>
				api.PATCH("/api/v1/me/lists/{list_id}/entries/{code}/", {
					params: { path: { list_id, code } },
					body,
					...options,
				}),
			),
		removeEntry: (list_id: string, code: string) =>
			send<undefined>((options) =>
				api.DELETE("/api/v1/me/lists/{list_id}/entries/{code}/", {
					params: { path: { list_id, code } },
					...options,
				}),
			),
	};
}

let client: ReturnType<typeof listsClient> | undefined;

export function browserLists() {
	client ??= listsClient({
		baseUrl: window.location.origin,
		fetch: (request) => window.fetch(request),
		storage: window.localStorage,
	});
	return client;
}

/** Keys carry the Üye; never fresh, as for Favoriler. */
export const listsKey = (email: string) => ["me", email, "lists"];

/** The first page is all of them: there are at most 20. */
export const listsQuery = (email: string) =>
	queryOptions({
		queryKey: [...listsKey(email), "all"],
		queryFn: () => browserLists().list(1),
		staleTime: 0,
	});

export const entriesQuery = (email: string, listId: string, page: number) =>
	queryOptions({
		queryKey: [...listsKey(email), listId, page],
		queryFn: () => browserLists().entries(listId, page),
		staleTime: 0,
	});
