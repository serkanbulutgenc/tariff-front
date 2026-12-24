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

/** Shorter text than this gets no Öneri. */
export const MIN_SUGGEST_LENGTH = 2;
const SUGGESTION_LIMIT = 8;

type Answer<R> = { results: R[]; count: number; similar?: boolean };

/** What the search modal shows under its box. */
export type SuggestionView<R> =
	| { kind: "before" }
	| { kind: "waiting" }
	| { kind: "down" }
	| { kind: "none" }
	| { kind: "results"; results: R[]; similar: boolean };

export function suggestionView<R>(
	text: string,
	answer: {
		/** Null while search is down; undefined until there is an answer. */
		data: Answer<R> | null | undefined;
		isError: boolean;
		/** The answer is for an earlier text than the one in the box. */
		stale: boolean;
	},
): SuggestionView<R> {
	if (text.trim().length < MIN_SUGGEST_LENGTH) return { kind: "before" };
	const { data, isError, stale } = answer;
	// An earlier text's failure or emptiness says nothing about this one.
	if (stale && !data?.count) return { kind: "waiting" };
	if (isError || data === null) return { kind: "down" };
	if (data === undefined) return { kind: "waiting" };
	if (data.count === 0) return { kind: "none" };
	return {
		kind: "results",
		results: data.results.slice(0, SUGGESTION_LIMIT),
		similar: !!data.similar,
	};
}

/** Ctrl+K, or ⌘K on a Mac. */
export function isSearchShortcut(event: {
	key: string;
	ctrlKey: boolean;
	metaKey: boolean;
	altKey: boolean;
	shiftKey: boolean;
}): boolean {
	const modified = event.ctrlKey || event.metaKey;
	if (!modified || event.altKey || event.shiftKey) return false;
	return event.key.toLowerCase() === "k";
}
