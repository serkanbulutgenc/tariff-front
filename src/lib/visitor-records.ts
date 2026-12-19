/**
 * A Ziyaretçi's Son Ziyaretler against the current edition. The list never
 * leaves the browser: it reads the index of every Kod, which is the same request
 * for everyone, and compares here.
 */
import createClient from "openapi-fetch";
import type { paths } from "./api/schema.gen";
import type { SavedRecord } from "./me";
import type { Visit } from "./recent";

/** The largest the API gives. */
const PAGE_SIZE = 5000;

export type VisitorRecord = Pick<SavedRecord, "code" | "name" | "found">;

export type CheckedVisits = {
	edition: number;
	missing: number;
	records: VisitorRecord[];
};

type Dependencies = {
	/** Empty in a browser: the API is on the page's own origin. */
	baseUrl: string;
	fetch: (request: Request) => Promise<Response>;
};

/** Null if the whole index cannot be read: then nothing is claimed. */
export async function visitorRecords(
	dependencies: Dependencies,
	visits: Visit[],
): Promise<CheckedVisits | null> {
	const api = createClient<paths>(dependencies);
	const codes = new Set<string>();
	let edition: number | undefined;

	try {
		for (let page = 1; ; page++) {
			const { data } = await api.GET("/api/v1/nodes/index/", {
				params: { query: { page, page_size: PAGE_SIZE } },
				signal: AbortSignal.timeout(10_000),
			});
			// A publish between two pages would mix two editions.
			if (!data || (edition && data.edition !== edition)) return null;
			edition = data.edition;
			for (const { code } of data.results) codes.add(code);
			if (page * data.page_size >= data.count) break;
		}
	} catch {
		return null;
	}

	const records = visits.map(({ code, name }) => ({
		code,
		name,
		found: codes.has(code),
	}));
	const missing = records.filter((record) => !record.found).length;
	return { edition, missing, records };
}
