/**
 * Where the mentions of a text lead. A failure leaves them as plain text and
 * never fails the page: prefetch it, do not ensure it.
 */
import { queryOptions, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { apiClient } from "./api/client";
import type { components } from "./api/schema.gen";
import { unwrap } from "./api/unwrap";
import { type AtifRequest, atifRequest } from "./atif";

export type AtifCode = components["schemas"]["AtifCode"];
export type Atiflar = {
	codes: Record<string, AtifCode>;
	sections: Record<string, string>;
};

/** The API's limit for one request. */
export const CHUNK = 100;

async function load({ codes, sections }: AtifRequest): Promise<Atiflar> {
	const found: Atiflar = { codes: {}, sections: {} };
	const chunks = Math.max(
		Math.ceil(codes.length / CHUNK),
		sections.length > 0 ? 1 : 0,
	);
	await Promise.all(
		Array.from({ length: chunks }, async (_, i) => {
			const data = await unwrap(
				apiClient().GET("/api/v1/atiflar/", {
					params: {
						query: {
							codes: codes.slice(i * CHUNK, (i + 1) * CHUNK).join(","),
							sections: i === 0 ? sections.join(",") : "",
						},
					},
					signal: AbortSignal.timeout(10_000),
				}),
			);
			for (const code of data.codes) found.codes[code.asked] = code;
			for (const { no, name } of data.sections) found.sections[no] = name;
		}),
	);
	return found;
}

export const atifQuery = (request: AtifRequest) =>
	queryOptions({
		queryKey: ["atiflar", request.codes, request.sections],
		queryFn: () => load(request),
		enabled: request.codes.length + request.sections.length > 0,
		retry: false,
	});

/** For a loader: the links are then in the server render. */
export function prefetchAtiflar(
	queryClient: {
		prefetchQuery: (o: ReturnType<typeof atifQuery>) => unknown;
	},
	source: string | null | undefined,
) {
	const request = atifRequest(source ?? "");
	if (request.codes.length + request.sections.length === 0) return;
	return queryClient.prefetchQuery(atifQuery(request));
}

/** The targets of `source`'s mentions; undefined until they are known. */
export function useAtiflar(
	source: string | null | undefined,
): Atiflar | undefined {
	const request = useMemo(() => atifRequest(source ?? ""), [source]);
	return useQuery(atifQuery(request)).data;
}
