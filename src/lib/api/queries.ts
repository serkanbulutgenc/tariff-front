import { queryOptions } from "@tanstack/react-query";
import { codeName, pathTitles, titleCase, withTitle } from "#/lib/titles";
import { apiClient } from "./client";
import type { components } from "./schema.gen";
import { unwrap, unwrapInput, unwrapPublished, unwrapSearch } from "./unwrap";

const timeout = () => AbortSignal.timeout(10_000);

export const sectionsQuery = () =>
	queryOptions({
		queryKey: ["sections"],
		queryFn: async () => {
			const data = await unwrapPublished(
				apiClient().GET("/api/v1/sections/", { signal: timeout() }),
			);
			return (
				data && {
					...data,
					sections: data.sections.map((section) => ({
						...section,
						name: titleCase(section.name),
					})),
				}
			);
		},
	});

export const sectionQuery = (no: number) =>
	queryOptions({
		queryKey: ["sections", no],
		queryFn: async () => {
			const data = await unwrap(
				apiClient().GET("/api/v1/sections/{no}/", {
					params: { path: { no } },
					signal: timeout(),
				}),
			);
			return {
				...data,
				name: titleCase(data.name),
				children: data.children.map(withTitle),
			};
		},
	});

export const nodeQuery = (code: string) =>
	queryOptions({
		queryKey: ["nodes", code],
		queryFn: async () => {
			const data = await unwrap(
				apiClient().GET("/api/v1/nodes/{code}/", {
					params: { path: { code } },
					signal: timeout(),
				}),
			);
			return {
				...data,
				name: codeName(data.code, data.name),
				ancestors: data.ancestors.map(withTitle),
				children: data.children.map(withTitle),
			};
		},
	});

export const metaQuery = () =>
	queryOptions({
		queryKey: ["meta"],
		queryFn: () =>
			unwrap(apiClient().GET("/api/v1/meta/", { signal: timeout() })),
	});

/** Every Ülke. Which Menşe Grubu holds one is on the GTİP's rates. */
export const countriesQuery = () =>
	queryOptions({
		queryKey: ["countries"],
		queryFn: async () => {
			const data = await unwrap(
				apiClient().GET("/api/v1/countries/", { signal: timeout() }),
			);
			return data.countries;
		},
	});

export const searchQuery = (q: string, page: number) =>
	queryOptions({
		queryKey: ["search", q, page],
		queryFn: async ({ signal }) => {
			const data = await unwrapSearch(
				apiClient().GET("/api/v1/search/", {
					params: { query: { q, page } },
					// The search modal drops what has been typed past.
					signal: AbortSignal.any([signal, timeout()]),
				}),
			);
			return (
				data && {
					...data,
					results: data.results.map((result) => ({
						...result,
						name:
							result.level === "section"
								? titleCase(result.name)
								: codeName(result.code, result.name),
						path: pathTitles(result.path),
					})),
				}
			);
		},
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
