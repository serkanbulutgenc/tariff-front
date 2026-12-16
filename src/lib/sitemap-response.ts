import { isNotFound } from "@tanstack/react-router";

/**
 * A sitemap built from API data. A null body or an API 404 is a 404; any other
 * failure is a 503, so that a crawler comes back instead of dropping the URLs.
 */
export async function sitemapResponse(
	build: () => Promise<string | null>,
): Promise<Response> {
	try {
		const body = await build();
		if (body === null) return new Response(null, { status: 404 });
		return new Response(body, {
			headers: { "Content-Type": "application/xml; charset=utf-8" },
		});
	} catch (error) {
		return new Response(null, { status: isNotFound(error) ? 404 : 503 });
	}
}
