/** The pure logic of the search page and its URL. */

export type SearchParams = { q?: string; sayfa?: number };

// The limits of GET /api/v1/search/.
export const MAX_QUERY_LENGTH = 200;
const MAX_PAGE = 5000;

/**
 * The router's default reads values as JSON, so the code "101" would come out
 * as a number. A plain GET form needs plain text, both ways.
 */
export function parseQueryString(search: string): Record<string, string> {
	return Object.fromEntries(new URLSearchParams(search));
}

export function stringifyQueryString(search: Record<string, unknown>): string {
	const params = new URLSearchParams();
	for (const [key, value] of Object.entries(search)) {
		if (value !== undefined) params.set(key, String(value));
	}
	const written = params.toString();
	return written && `?${written}`;
}

/** `/ara?q=&sayfa=`; the first page has no `sayfa`. */
export function parseSearchParams(
	search: Record<string, unknown>,
): SearchParams {
	const q = String(search.q ?? "").slice(0, MAX_QUERY_LENGTH);
	const page = Number(search.sayfa);
	const later = Number.isInteger(page) && page > 1 && page <= MAX_PAGE;
	return { q: q || undefined, sayfa: later ? page : undefined };
}

export function pageCount(count: number, pageSize: number): number {
	return Math.min(MAX_PAGE, Math.max(1, Math.ceil(count / pageSize)));
}
