/**
 * The public side of Yazı: /api/v1/yazilar/. It needs no account, so these run on
 * the server render too. While YAZI_ENABLED is off nothing is asked of the API.
 */
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { apiClient } from "./api/client";
import type { components } from "./api/schema.gen";
import { unwrap } from "./api/unwrap";
import { kodCardCodes } from "./markdown-directives";
import { membershipFlag } from "./membership-flag";

export type PublicYazi = components["schemas"]["PublicYaziOut"];
export type PublicYaziSummary = components["schemas"]["PublicYaziSummary"];
export type PublicYaziPage = components["schemas"]["PublicYaziPage"];

/** The pages' size; the API's default. */
export const PAGE_SIZE = 20;
/** What the home page shows. */
export const LATEST = 3;
/** Kod cards loaded for one Yazı; the rest show only their number. */
export const MAX_KOD_CARDS = 12;

const timeout = () => AbortSignal.timeout(10_000);

/**
 * Whether this deployment shows Yazılar: the server's YAZI_ENABLED, the same
 * variable Django reads. While off, every public surface is a 404 or absent.
 */
const getYaziEnabled = createServerFn().handler(() =>
	membershipFlag(process.env.YAZI_ENABLED),
);

export const yaziEnabledQuery = () =>
	queryOptions({
		queryKey: ["yazi-enabled"],
		queryFn: () => getYaziEnabled(),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});

export const publicYaziListQuery = (page: number, pageSize = PAGE_SIZE) =>
	queryOptions({
		queryKey: ["public-yazilar", page, pageSize],
		queryFn: () =>
			unwrap(
				apiClient().GET("/api/v1/yazilar/", {
					params: { query: { page, page_size: pageSize } },
					signal: timeout(),
				}),
			),
	});

export const publicYaziQuery = (slug: string) =>
	queryOptions({
		queryKey: ["public-yazilar", slug],
		queryFn: () =>
			unwrap(
				apiClient().GET("/api/v1/yazilar/{slug}/", {
					params: { path: { slug } },
					signal: timeout(),
				}),
			),
	});

/**
 * The Yazılar of a Kod page. A failure here leaves the list out and does not
 * fail the tariff page.
 */
export const publicYaziForCodeQuery = (code: string) =>
	queryOptions({
		queryKey: ["public-yazilar", "kod", code],
		queryFn: async (): Promise<PublicYaziSummary[]> => {
			try {
				const { data } = await apiClient().GET("/api/v1/yazilar/kod/{code}/", {
					params: { path: { code } },
					signal: timeout(),
				});
				return data?.results ?? [];
			} catch {
				return [];
			}
		},
	});

const getNode = (code: string) =>
	apiClient().GET("/api/v1/nodes/{code}/", {
		params: { path: { code } },
		signal: timeout(),
	});

/** What the Kod cards of a text show: the Kod's name, or null if it has gone. */
export const kodCardQuery = (code: string) =>
	queryOptions({
		queryKey: ["kod-card", code],
		queryFn: async (): Promise<{ name: string } | null> => {
			let result: Awaited<ReturnType<typeof getNode>>;
			try {
				result = await getNode(code);
			} catch {
				throw new Error("api_unavailable");
			}
			const { data, response } = result;
			// No such Kod in the Geçerli Sürüm, or no Geçerli Sürüm at all.
			if (response.status === 404 || response.status === 503) return null;
			if (!data) throw new Error("api_unavailable");
			return { name: data.name };
		},
	});

/** The cards of the Kods that a text names, by Kod. */
export async function loadKodCards(
	load: (code: string) => Promise<{ name: string } | null>,
	body: string,
): Promise<Record<string, { name: string } | null>> {
	const codes = kodCardCodes(body).slice(0, MAX_KOD_CARDS);
	const cards = await Promise.all(codes.map(load));
	return Object.fromEntries(codes.map((code, i) => [code, cards[i] ?? null]));
}

const dateFormat = new Intl.DateTimeFormat("tr-TR", {
	dateStyle: "long",
	timeZone: "Europe/Istanbul",
});

/** `17 Aralık 2026`; the same on the server and in the browser. */
export function formatDate(iso: string): string {
	return dateFormat.format(new Date(iso));
}

/** Only a link a visitor can safely follow. */
export function isWebUrl(value: string): boolean {
	return /^https?:\/\//i.test(value) && URL.canParse(value);
}
