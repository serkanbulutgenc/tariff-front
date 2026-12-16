import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "./client";
import type { components } from "./schema.gen";
import { unwrap, unwrapInput, unwrapPublished, unwrapSearch } from "./unwrap";

const timeout = () => AbortSignal.timeout(10_000);

export const sectionsQuery = () =>
	queryOptions({
		queryKey: ["sections"],
		queryFn: () =>
			unwrapPublished(
				apiClient().GET("/api/v1/sections/", { signal: timeout() }),
			),
	});

export const sectionQuery = (no: number) =>
	queryOptions({
		queryKey: ["sections", no],
		queryFn: () =>
			unwrap(
				apiClient().GET("/api/v1/sections/{no}/", {
					params: { path: { no } },
					signal: timeout(),
				}),
			),
	});

export const nodeQuery = (code: string) =>
	queryOptions({
		queryKey: ["nodes", code],
		queryFn: () =>
			unwrap(
				apiClient().GET("/api/v1/nodes/{code}/", {
					params: { path: { code } },
					signal: timeout(),
				}),
			),
	});

export const metaQuery = () =>
	queryOptions({
		queryKey: ["meta"],
		queryFn: () =>
			unwrap(apiClient().GET("/api/v1/meta/", { signal: timeout() })),
	});

export const searchQuery = (q: string, page: number) =>
	queryOptions({
		queryKey: ["search", q, page],
		queryFn: () =>
			unwrapSearch(
				apiClient().GET("/api/v1/search/", {
					params: { query: { q, page } },
					signal: timeout(),
				}),
			),
	});

export const calculationQuery = (
	body: components["schemas"]["CalculationIn"],
) =>
	queryOptions({
		queryKey: ["calculate", body],
		queryFn: () =>
			unwrapInput(
				apiClient().POST("/api/v1/calculate/", { body, signal: timeout() }),
			),
	});
