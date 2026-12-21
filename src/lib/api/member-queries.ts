import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "#/lib/auth/store";
import { member, memberClient, memberOk } from "./member";

/** Personal data is read by the browser only, and only while signed in. */
function useMemberQuery<T>(
	key: readonly unknown[],
	fn: () => Promise<T>,
	enabled = true,
) {
	const { token, pending } = useAuth();
	return useQuery({
		queryKey: ["me", token, ...key],
		queryFn: fn,
		enabled: token !== null && !pending && enabled,
	});
}

function useInvalidateMe() {
	const client = useQueryClient();
	return () => client.invalidateQueries({ queryKey: ["me"] });
}

export const useFavorites = (page: number) =>
	useMemberQuery(["favorites", page], () =>
		member(
			memberClient().GET("/api/v1/me/favorites/", {
				params: { query: { page } },
			}),
		),
	);

/** Every favourite's code, for "is this one saved": a Üye's list is short. */
export function useFavoriteCodes() {
	return useMemberQuery(["favorite-codes"], async () => {
		const codes = new Set<string>();
		for (let page = 1; page <= 20; page++) {
			const data = await member(
				memberClient().GET("/api/v1/me/favorites/", {
					params: { query: { page } },
				}),
			);
			for (const record of data.results) codes.add(record.code);
			if (page * data.page_size >= data.count) break;
		}
		return codes;
	});
}

export function useToggleFavorite() {
	const invalidate = useInvalidateMe();
	return useMutation({
		mutationFn: ({ code, saved }: { code: string; saved: boolean }) =>
			saved
				? memberOk(
						memberClient().DELETE("/api/v1/me/favorites/{code}/", {
							params: { path: { code } },
						}),
					)
				: memberOk(
						memberClient().PUT("/api/v1/me/favorites/{code}/", {
							params: { path: { code } },
						}),
					),
		onSuccess: invalidate,
	});
}

export const useLists = () =>
	useMemberQuery(["lists"], () =>
		member(memberClient().GET("/api/v1/me/lists/", { params: { query: {} } })),
	);

export const useListEntries = (listId: string, page: number) =>
	useMemberQuery(["list", listId, page], () =>
		member(
			memberClient().GET("/api/v1/me/lists/{list_id}/entries/", {
				params: { path: { list_id: listId }, query: { page } },
			}),
		),
	);

export function useListActions() {
	const invalidate = useInvalidateMe();
	return {
		create: useMutation({
			mutationFn: (name: string) =>
				member(memberClient().POST("/api/v1/me/lists/", { body: { name } })),
			onSuccess: invalidate,
		}),
		remove: useMutation({
			mutationFn: (listId: string) =>
				memberOk(
					memberClient().DELETE("/api/v1/me/lists/{list_id}/", {
						params: { path: { list_id: listId } },
					}),
				),
			onSuccess: invalidate,
		}),
		add: useMutation({
			mutationFn: ({ listId, code }: { listId: string; code: string }) =>
				memberOk(
					memberClient().PUT("/api/v1/me/lists/{list_id}/entries/{code}/", {
						params: { path: { list_id: listId, code } },
					}),
				),
			onSuccess: invalidate,
		}),
		removeEntry: useMutation({
			mutationFn: ({ listId, code }: { listId: string; code: string }) =>
				memberOk(
					memberClient().DELETE("/api/v1/me/lists/{list_id}/entries/{code}/", {
						params: { path: { list_id: listId, code } },
					}),
				),
			onSuccess: invalidate,
		}),
	};
}

export const useRecent = () =>
	useMemberQuery(["recent"], () =>
		member(memberClient().GET("/api/v1/me/recent/", { params: { query: {} } })),
	);

export function useRecentActions() {
	const invalidate = useInvalidateMe();
	return {
		clear: useMutation({
			mutationFn: () => memberOk(memberClient().DELETE("/api/v1/me/recent/")),
			onSuccess: invalidate,
		}),
	};
}

export function recordRecent(code: string) {
	return memberOk(
		memberClient().POST("/api/v1/me/recent/", { body: { codes: [code] } }),
	);
}

export async function exportAccount(password: string) {
	return member(
		memberClient().POST("/api/v1/me/export/", { body: { password } }),
	);
}

export async function deleteAccount(password: string) {
	return memberOk(
		memberClient().POST("/api/v1/me/delete/", { body: { password } }),
	);
}
