import { queryOptions } from "@tanstack/react-query";
import { apiClient } from "./client";
import { unwrap } from "./unwrap";

const timeout = () => AbortSignal.timeout(10_000);

export const sectionsQuery = () =>
	queryOptions({
		queryKey: ["sections"],
		queryFn: () =>
			unwrap(apiClient().GET("/api/v1/sections/", { signal: timeout() })),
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
