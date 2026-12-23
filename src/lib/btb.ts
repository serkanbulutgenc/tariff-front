/**
 * The Bağlayıcı Tarife Bilgileri (BTB) of a Kod page: /api/v1/btb/kod/{code}/.
 * They need no account, so these run on the server render too. While BTB_ENABLED
 * is off nothing is asked of the API.
 */
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { apiClient } from "./api/client";
import type { components } from "./api/schema.gen";
import { membershipFlag } from "./membership-flag";
import { reportError } from "./report-error";

export type BtbEntry = components["schemas"]["BtbOut"];

/** How many entries the API returns for a Kod; `count` stays the real total. */
export const BTB_LIMIT = 100;
/** A slow BTB answer must never hold the Kod page back. */
export const BTB_TIMEOUT_MS = 3_000;

/** What the Kod page knows of its BTBs. */
export type BtbResult =
	| {
			status: "ok";
			count: number;
			/** When the last complete walk of the source ended; null if none. */
			syncedAt: string | null;
			results: BtbEntry[];
	  }
	| { status: "unavailable" };

/**
 * Whether this deployment shows BTBs: the server's BTB_ENABLED, the same variable
 * Django reads. While off, the API path is a 404 and the page has no tab.
 */
const getBtbEnabled = createServerFn().handler(() =>
	membershipFlag(process.env.BTB_ENABLED),
);

export const btbEnabledQuery = () =>
	queryOptions({
		queryKey: ["btb-enabled"],
		queryFn: () => getBtbEnabled(),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});

type BtbResponse = Promise<{
	data?: components["schemas"]["BtbList"];
	response: Response;
}>;

/**
 * The result of the API call. Any failure (network, timeout, an error status)
 * becomes "unavailable" and is reported, so that it can never fail the page.
 */
export async function readBtb(
	request: BtbResponse,
	report: (error: unknown) => void | Promise<void> = reportError,
): Promise<BtbResult> {
	try {
		const { data, response } = await request;
		if (!data) throw new Error(`btb_unavailable_${response.status}`);
		return {
			status: "ok",
			count: data.count,
			syncedAt: data.synced_at,
			results: data.results,
		};
	} catch (error) {
		try {
			await report(error);
		} catch {
			// Reporting must not fail the page either.
		}
		return { status: "unavailable" };
	}
}

/** The BTBs citing exactly this Kod; the default staleTime matches max-age=300. */
export const btbForCodeQuery = (code: string) =>
	queryOptions({
		queryKey: ["btb", "kod", code],
		queryFn: (): Promise<BtbResult> =>
			readBtb(
				apiClient().GET("/api/v1/btb/kod/{code}/", {
					params: { path: { code } },
					signal: AbortSignal.timeout(BTB_TIMEOUT_MS),
				}),
			),
	});

/** The tab's label: "BTB (143)", or just "BTB" when the list could not load. */
export function btbTabLabel(result: BtbResult, name: string): string {
	return result.status === "ok" ? `${name} (${result.count})` : name;
}

/** A Kod with no BTB has no tab and no empty box; a failed load still shows one. */
export function hasBtbTab(result: BtbResult | undefined): result is BtbResult {
	return (
		result !== undefined &&
		(result.status === "unavailable" || result.count > 0)
	);
}

/** Fewer entries than the real total: the rest is on GTB's own search page. */
export function isTruncated(result: BtbResult): boolean {
	return result.status === "ok" && result.results.length < result.count;
}

const dayFormat = new Intl.DateTimeFormat("en-GB", {
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
	timeZone: "Europe/Istanbul",
});

/** `23/12/2026` from a date (`2026-12-23`) as GTB shows it; no time zone applies. */
export function formatBtbDate(isoDate: string): string {
	const [year, month, day] = isoDate.slice(0, 10).split("-");
	return `${day}/${month}/${year}`;
}

/** `23/12/2026` from a timestamp, by the clock in Türkiye; the same on server and browser. */
export function formatSyncedAt(iso: string): string {
	return dayFormat.format(new Date(iso));
}
