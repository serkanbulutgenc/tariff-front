/**
 * A Ziyaretçi's Son Ziyaretler against the current edition. The list stays in
 * the browser: each Kod is only read, as opening its page would.
 */
import createClient from "openapi-fetch";
import type { paths } from "./api/schema.gen";
import type { SavedRecord } from "./me";
import type { Visit } from "./recent";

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

/** Null while the current edition cannot be read: then nothing is claimed. */
export async function visitorRecords(
	dependencies: Dependencies,
	visits: Visit[],
): Promise<CheckedVisits | null> {
	const api = createClient<paths>(dependencies);
	const options = () => ({ signal: AbortSignal.timeout(10_000) });

	/** Missing only if the API says so; any other failure keeps the row as is. */
	async function check({ code, name }: Visit): Promise<VisitorRecord> {
		try {
			const { data, error, response } = await api.GET("/api/v1/nodes/{code}/", {
				params: { path: { code } },
				...options(),
			});
			if (data) return { code, name: data.name, found: true };
			const gone =
				response.status === 404 &&
				(error as { code?: string } | undefined)?.code === "node_not_found";
			return { code, name, found: !gone };
		} catch {
			return { code, name, found: true };
		}
	}

	let edition: number;
	try {
		const { data } = await api.GET("/api/v1/meta/", options());
		if (!data) return null;
		edition = data.edition;
	} catch {
		return null;
	}
	const records = await Promise.all(visits.map(check));
	const missing = records.filter((record) => !record.found).length;
	return { edition, missing, records };
}
