import { createFileRoute } from "@tanstack/react-router";
import {
	fetchNodeIndex,
	fetchPublicYazilar,
	fetchSections,
} from "#/lib/api/sitemap";
import { siteOrigin } from "#/lib/origin";
import { yaziEnabled } from "#/lib/public-yazi-server";
import { pageUrls, parseSitemapFile, urlSet, yaziUrls } from "#/lib/sitemap";
import { sitemapResponse } from "#/lib/sitemap-response";

export const Route = createFileRoute("/sitemaps/$file")({
	server: {
		handlers: {
			GET: ({ params }) => sitemapResponse(() => sitemap(params.file)),
		},
	},
});

async function sitemap(file: string): Promise<string | null> {
	const requested = parseSitemapFile(file);
	if (requested === null) return null;
	const origin = siteOrigin();
	if (origin === null) throw new Error("SITE_HOSTS is not set");

	if (requested.kind === "pages") {
		const { sections } = await fetchSections();
		return urlSet(pageUrls(origin, sections));
	}

	if (requested.kind === "yazilar") {
		// No file while the Yazılar are not shown.
		if (!yaziEnabled()) return null;
		const { results } = await fetchPublicYazilar();
		return urlSet(
			yaziUrls(
				origin,
				results.map(({ slug }) => slug),
			),
		);
	}

	// A page past the end is empty; one past the API's limit fails validation.
	const { results } = await fetchNodeIndex(requested.page);
	if (results.length === 0) return null;
	return urlSet(results.map(({ code }) => `${origin}/tarife/${code}`));
}
