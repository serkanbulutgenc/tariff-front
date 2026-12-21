import { createFileRoute } from "@tanstack/react-router";
import { fetchNodeIndex } from "#/lib/api/sitemap";
import { siteOrigin } from "#/lib/origin";
import { yaziEnabled } from "#/lib/public-yazi-server";
import { sitemapFiles, sitemapIndex } from "#/lib/sitemap";
import { sitemapResponse } from "#/lib/sitemap-response";

export const Route = createFileRoute("/sitemap.xml")({
	server: {
		handlers: {
			GET: () =>
				sitemapResponse(async () => {
					const origin = siteOrigin();
					if (origin === null) throw new Error("SITE_HOSTS is not set");
					const { count } = await fetchNodeIndex(1, 1);
					return sitemapIndex(
						sitemapFiles(count, yaziEnabled()).map(
							(file) => `${origin}/sitemaps/${file}`,
						),
					);
				}),
		},
	},
});
