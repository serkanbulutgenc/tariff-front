import { createFileRoute } from "@tanstack/react-router";
import { fetchNodeIndex, fetchSections } from "#/lib/api/sitemap";
import { siteOrigin } from "#/lib/origin";
import { parseSitemapFile, urlSet } from "#/lib/sitemap";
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
		return urlSet([
			`${origin}/`,
			...sections.map((section) => `${origin}/bolum/${section.no}`),
		]);
	}

	// A page past the end is empty; one past the API's limit fails validation.
	const { results } = await fetchNodeIndex(requested.page);
	if (results.length === 0) return null;
	return urlSet(results.map(({ code }) => `${origin}/tarife/${code}`));
}
