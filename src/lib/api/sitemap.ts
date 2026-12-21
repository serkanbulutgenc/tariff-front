import { SITEMAP_PAGE_SIZE } from "../sitemap";
import { apiClient } from "./client";
import { unwrap } from "./unwrap";

// For server routes: these are not page data and are not cached.
const timeout = () => AbortSignal.timeout(10_000);

export const fetchSections = () =>
	unwrap(apiClient().GET("/api/v1/sections/", { signal: timeout() }));

export const fetchNodeIndex = (page: number, pageSize = SITEMAP_PAGE_SIZE) =>
	unwrap(
		apiClient().GET("/api/v1/nodes/index/", {
			params: { query: { page, page_size: pageSize } },
			signal: timeout(),
		}),
	);

export const fetchPublicYazilar = () =>
	unwrap(
		apiClient().GET("/api/v1/yazilar/", {
			params: { query: { page: 1, page_size: SITEMAP_PAGE_SIZE } },
			signal: timeout(),
		}),
	);
