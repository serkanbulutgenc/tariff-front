import { queryOptions } from "@tanstack/react-query";
import { createServerFn, createServerOnlyFn } from "@tanstack/react-start";
import { publicOrigin } from "./seo";

/**
 * The public origin from the server's SITE_HOSTS, never from the request: the
 * site may answer to several names and has one canonical one.
 */
export const siteOrigin = createServerOnlyFn(() =>
	publicOrigin(process.env.SITE_HOSTS),
);

const getSiteOrigin = createServerFn().handler(() => siteOrigin());

/**
 * `siteOrigin` for route loaders, which also run in the browser. The value
 * comes with the server render and lasts as long as the page.
 */
export const siteOriginQuery = () =>
	queryOptions({
		queryKey: ["site-origin"],
		queryFn: () => getSiteOrigin(),
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});
