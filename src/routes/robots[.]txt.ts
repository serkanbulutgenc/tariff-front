import { createFileRoute } from "@tanstack/react-router";
import { siteOrigin } from "#/lib/origin";
import { robotsTxt } from "#/lib/sitemap";

export const Route = createFileRoute("/robots.txt")({
	server: {
		handlers: {
			GET: () =>
				new Response(robotsTxt(siteOrigin()), {
					headers: { "Content-Type": "text/plain; charset=utf-8" },
				}),
		},
	},
});
