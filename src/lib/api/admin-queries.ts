import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "#/lib/auth/store";
import { member, memberClient, memberOk } from "./member";
import type { components } from "./schema.gen";

export type YaziIn = components["schemas"]["YaziIn"];

/** Whether this session is a Yönetici: the panel's API answers 404 to anyone else. */
export function useIsAdmin(): boolean | null {
	const { token, pending } = useAuth();
	const { data } = useQuery({
		queryKey: ["yonetim", token, "oturum"],
		queryFn: async () => {
			const { response } = await memberClient().GET("/api/v1/yonetim/oturum/");
			return response.ok;
		},
		enabled: token !== null && !pending,
		staleTime: 5 * 60_000,
	});
	if (token === null || pending) return false;
	return data ?? null;
}

const keyOf = (token: string | null, ...rest: unknown[]) => [
	"yonetim",
	token,
	...rest,
];

function useAdminQuery<T>(key: unknown[], fn: () => Promise<T>) {
	const { token } = useAuth();
	return useQuery({
		queryKey: keyOf(token, ...key),
		queryFn: fn,
		enabled: token !== null,
	});
}

function useInvalidateAdmin() {
	const client = useQueryClient();
	return () => client.invalidateQueries({ queryKey: ["yonetim"] });
}

export const useAdminYazilar = (page: number) =>
	useAdminQuery(["yazilar", page], () =>
		member(
			memberClient().GET("/api/v1/yonetim/yazilar/", {
				params: { query: { page } },
			}),
		),
	);

export const useAdminYazi = (id: number) =>
	useAdminQuery(["yazi", id], () =>
		member(
			memberClient().GET("/api/v1/yonetim/yazilar/{yazi_id}/", {
				params: { path: { yazi_id: id } },
			}),
		),
	);

export function useYaziActions() {
	const invalidate = useInvalidateAdmin();
	return {
		create: useMutation({
			mutationFn: (title: string) =>
				member(
					memberClient().POST("/api/v1/yonetim/yazilar/", { body: { title } }),
				),
			onSuccess: invalidate,
		}),
		save: useMutation({
			mutationFn: ({ id, body }: { id: number; body: YaziIn }) =>
				member(
					memberClient().PUT("/api/v1/yonetim/yazilar/{yazi_id}/", {
						params: { path: { yazi_id: id } },
						body,
					}),
				),
			onSuccess: invalidate,
		}),
		publish: useMutation({
			mutationFn: ({ id, body }: { id: number; body: YaziIn }) =>
				member(
					memberClient().POST("/api/v1/yonetim/yazilar/{yazi_id}/publish/", {
						params: { path: { yazi_id: id } },
						body,
					}),
				),
			onSuccess: invalidate,
		}),
		unpublish: useMutation({
			mutationFn: (id: number) =>
				member(
					memberClient().POST("/api/v1/yonetim/yazilar/{yazi_id}/unpublish/", {
						params: { path: { yazi_id: id } },
					}),
				),
			onSuccess: invalidate,
		}),
		remove: useMutation({
			mutationFn: (id: number) =>
				memberOk(
					memberClient().DELETE("/api/v1/yonetim/yazilar/{yazi_id}/", {
						params: { path: { yazi_id: id } },
					}),
				),
			onSuccess: invalidate,
		}),
	};
}

export const useUyeler = (q: string, page: number) =>
	useAdminQuery(["uyeler", q, page], () =>
		member(
			memberClient().POST("/api/v1/yonetim/uyeler/search/", {
				body: { q, page },
			}),
		),
	);

export function useUyeActions() {
	const invalidate = useInvalidateAdmin();
	return {
		disable: useMutation({
			mutationFn: (id: number) =>
				member(
					memberClient().POST("/api/v1/yonetim/uyeler/{uye_id}/disable/", {
						params: { path: { uye_id: id } },
					}),
				),
			onSuccess: invalidate,
		}),
		enable: useMutation({
			mutationFn: (id: number) =>
				member(
					memberClient().POST("/api/v1/yonetim/uyeler/{uye_id}/enable/", {
						params: { path: { uye_id: id } },
					}),
				),
			onSuccess: invalidate,
		}),
	};
}

export const useTariffOverview = () =>
	useAdminQuery(["tarife"], () =>
		member(memberClient().GET("/api/v1/yonetim/tarife/")),
	);
