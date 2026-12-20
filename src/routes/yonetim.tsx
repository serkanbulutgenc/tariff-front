import { createFileRoute, notFound, Outlet } from "@tanstack/react-router";
import { messages } from "#/lib/messages";
import { panelQuery } from "#/lib/panel";
import { pageHead } from "#/lib/seo";

/** Everything under /yonetim: not there while the panel is off. */
export const Route = createFileRoute("/yonetim")({
	loader: async ({ context }) => {
		if (!(await context.queryClient.ensureQueryData(panelQuery()))) {
			throw notFound();
		}
	},
	head: () =>
		pageHead({
			title: `${messages.panel.title} | ${messages.app.title}`,
			noindex: true,
		}),
	component: Outlet,
});
